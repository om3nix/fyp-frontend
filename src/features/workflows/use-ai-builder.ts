import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { agentsApi } from '@/lib/api/endpoints';
import { ApiError } from '@/lib/api/errors';
import { workflowsApi } from '@/lib/api/workflows';
import { queryKeys } from '@/lib/queries';
import { buildFrames, FRAME_MS, withAgentIds, type BuildFrame } from '@/lib/workflows/build-steps';
import { normalizeGraph } from '@/lib/workflows/graph';
import type { AssistantTurn, ProposedAgent, WorkflowGraph } from '@/lib/workflows/types';

export interface BuilderMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  tone?: 'error' | 'stopped';
  /** What the request needs that this workspace does not have. */
  missing?: string[];
  agents?: Array<{ id: string; name: string }>;
  /** The canvas was changed by this turn. */
  built?: boolean;
  issues?: string[];
}

const HISTORY_TURNS = 6;
const newId = () => crypto.randomUUID();

/**
 * The AI builder's conversation, and the drawing that follows each answer. The
 * server plans and checks the whole workflow first; this then plays it onto
 * the canvas one step at a time. Nothing is saved, but agents the workflow
 * needs are created here, as private drafts.
 */
export function useAiBuilder({ workspaceId, canCreateAgents, readGraph, onStart, onFrame, onDrawn, onBusy }: {
  workspaceId: string;
  canCreateAgents: boolean;
  readGraph: () => WorkflowGraph;
  /** Before the first change: the place to record an undo point. */
  onStart: () => void;
  /** `nodeId`: the step this change is about, if any. */
  onFrame: (graph: WorkflowGraph, nodeId?: string) => void;
  /** The drawing ended, finished or stopped. */
  onDrawn: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const client = useQueryClient();
  const [messages, setMessages] = useState<BuilderMessage[]>([]);
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'drawing'>('idle');
  const [frame, setFrame] = useState<BuildFrame | null>(null);
  const [progress, setProgress] = useState('');
  const [step, setStep] = useState({ at: 0, total: 0 });
  const run = useRef<{ abort: AbortController; hurry: boolean; wake?: () => void } | null>(null);
  // Leaving the page stops the request and the drawing.
  useEffect(() => () => { run.current?.abort.abort(); run.current?.wake?.(); }, []);

  const say = (message: Omit<BuilderMessage, 'id'>) => setMessages((previous) => [...previous, { id: newId(), ...message }]);

  const createAgents = async (proposed: ProposedAgent[], signal: AbortSignal) => {
    const created: Array<{ id: string; name: string }> = [];
    const ids = new Map<string, string>();
    for (const agent of canCreateAgents ? proposed : []) {
      if (signal.aborted) break;
      setProgress(`Creating the agent “${agent.name}”`);
      const grounded = agent.knowledgeBaseIds.length > 0;
      const saved = await agentsApi.create(workspaceId, {
        name: agent.name,
        instructions: agent.instructions,
        ...(agent.role ? { persona: { role: agent.role } } : {}),
        // Without documents to answer from, a strictly grounded agent could only decline.
        grounding: grounded ? 'STRICT' : 'BALANCED',
        citations: grounded,
        retrieval: { enabled: grounded, knowledgeBaseIds: agent.knowledgeBaseIds },
      });
      ids.set(agent.id, saved.id);
      created.push({ id: saved.id, name: saved.name });
    }
    if (created.length > 0) void client.invalidateQueries({ queryKey: queryKeys.agents(workspaceId) });
    return { created, ids };
  };

  const send = async (prompt: string) => {
    const text = prompt.trim();
    if (!text || run.current) return;
    const current = { abort: new AbortController(), hurry: false } as { abort: AbortController; hurry: boolean; wake?: () => void };
    run.current = current;
    const { signal } = current.abort;
    const history: AssistantTurn[] = messages.filter((message) => !message.tone && message.text).slice(-HISTORY_TURNS).map((message) => ({ role: message.role, content: message.text.slice(0, 1_000) }));
    say({ role: 'user', text });
    setPhase('thinking'); setProgress('Working out the steps…'); onBusy(true);
    let created: Array<{ id: string; name: string }> = [];
    let started = false;
    try {
      const plan = await workflowsApi.assist(workspaceId, { prompt: text, graph: normalizeGraph(readGraph()), ...(history.length ? { history } : {}) }, signal);
      if (!plan.graph) { say({ role: 'assistant', text: plan.reply || 'Tell me a little more about what the workflow should do.', missing: plan.missing }); return; }

      setPhase('drawing'); setStep({ at: 0, total: 0 });
      const agents = await createAgents(plan.newAgents, signal);
      created = agents.created;
      const frames = buildFrames(normalizeGraph(readGraph()), withAgentIds(plan.graph, agents.ids));
      if (frames.length > 0 && !signal.aborted) { onStart(); started = true; }
      setStep({ at: 0, total: frames.length });
      for (const [index, next] of frames.entries()) {
        if (signal.aborted) break;
        if (current.hurry) { onFrame(frames.at(-1)!.graph); break; }
        setFrame(next); setProgress(next.text); setStep({ at: index + 1, total: frames.length });
        onFrame(next.graph, next.nodeId);
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, FRAME_MS[next.kind]);
          current.wake = () => { clearTimeout(timer); resolve(); };
        });
      }
      if (started) onDrawn();
      if (signal.aborted) say({ role: 'assistant', tone: 'stopped', text: 'Stopped part-way.', agents: created, built: started });
      else say({ role: 'assistant', text: plan.reply || 'Done.', missing: plan.missing, agents: created, built: started, issues: [...new Set(plan.errors.map((issue) => issue.message))] });
    } catch (error) {
      if (signal.aborted) say({ role: 'assistant', tone: 'stopped', text: 'Stopped.', agents: created });
      else {
        const wait = error instanceof ApiError ? error.retryAfterSeconds : undefined;
        say({ role: 'assistant', tone: 'error', text: `${error instanceof Error ? error.message : 'That did not work.'}${wait ? ` Try again in ${wait} seconds.` : ''}`, agents: created });
      }
    } finally {
      run.current = null;
      setFrame(null); setPhase('idle'); setProgress(''); onBusy(false);
    }
  };

  return {
    messages, phase, frame, progress, step: step.at, total: step.total, send,
    stop: () => { run.current?.abort.abort(); run.current?.wake?.(); },
    finish: () => { if (run.current) { run.current.hurry = true; run.current.wake?.(); } },
  };
}
export type AiBuilder = ReturnType<typeof useAiBuilder>;
