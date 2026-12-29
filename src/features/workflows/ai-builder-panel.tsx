import { ArrowUp, CircleAlert, Save, Sparkles, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { AiBuilder } from './use-ai-builder';

const EXAMPLES = [
  'Read a support email, decide which department it belongs to, and open a ticket for IT problems.',
  'Answer a question from our policies, but ask a manager to approve before the answer is emailed.',
  'Aik complaint parho, uska khulasa banao aur mujhe email kar do.',
];

export function AiBuilderPanel({ builder, disabled, blank, dirty, canUndo, workspaceSlug, onUndo, onSave }: {
  builder: AiBuilder; disabled: boolean; blank: boolean; dirty: boolean; canUndo: boolean; workspaceSlug: string; onUndo: () => void; onSave: () => void;
}) {
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const { messages, phase } = builder;
  const idle = phase === 'idle';
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length, phase]);
  const send = (prompt: string) => {
    if (!prompt.trim() || !idle || disabled) return;
    setText('');
    void builder.send(prompt);
  };
  const lastBuilt = messages.findLast((message) => message.built)?.id;

  return <div className="space-y-4">
    {messages.length === 0 && <div className="space-y-3">
      <p className="text-xs leading-relaxed text-muted">Describe the job in your own words, in any language. The steps are planned and checked, then drawn on the canvas one by one. Nothing is saved until you save it.</p>
      <div className="space-y-2">{EXAMPLES.map((example) => <button key={example} type="button" disabled={disabled || !idle} onClick={() => setText(example)} className="block w-full rounded-lg border border-line px-3 py-2.5 text-left text-xs leading-relaxed transition hover:border-brand-500 hover:bg-brand-50/50 disabled:opacity-50">{example}</button>)}</div>
    </div>}
    <div className="space-y-3" aria-live="polite">
      {messages.map((message) => <div key={message.id} className={cn('rounded-xl px-3 py-2.5 text-xs leading-relaxed', message.role === 'user' ? 'ml-6 bg-brand-50 text-ink' : message.tone === 'error' ? 'border border-danger-200 bg-danger-50 text-danger-700' : 'border border-line bg-surface')}>
        <p dir="auto" className="whitespace-pre-wrap break-words">{message.text}</p>
        {!!message.missing?.length && <div className="mt-2.5 rounded-lg bg-warning-50 p-2 text-[11px] text-warning-700"><span className="flex items-center gap-1.5 font-medium"><CircleAlert className="size-3" />Not set up in this workspace</span><ul className="mt-1 list-disc pl-4">{message.missing.map((item) => <li key={item} dir="auto">{item}</li>)}</ul></div>}
        {!!message.agents?.length && <div className="mt-2.5 border-t border-line pt-2 text-[11px] text-muted">New agents, private to you until you publish them:<ul className="mt-1 space-y-0.5">{message.agents.map((agent) => <li key={agent.id}><Link className="text-brand-700 hover:underline" to={`/w/${workspaceSlug}/agents/${agent.id}`}>{agent.name}</Link></li>)}</ul></div>}
        {!!message.issues?.length && <div className="mt-2 text-[11px] text-warning-700"><p>Check this before you use it:</p><ul className="mt-1 list-disc space-y-0.5 pl-4">{message.issues.slice(0, 4).map((issue) => <li key={issue}>{issue}</li>)}</ul>{message.id === lastBuilt && idle && !disabled && <Button className="mt-2" size="xs" variant="secondary" onClick={() => send(`Fix this: ${message.issues?.slice(0, 4).join(' ')}`)}><Sparkles />Fix this</Button>}</div>}
        {message.id === lastBuilt && idle && dirty && <div className="mt-2.5 flex flex-wrap gap-2"><Button size="xs" onClick={onSave}><Save />Save draft</Button><Button size="xs" variant="secondary" disabled={!canUndo} onClick={onUndo}><Undo2 />Undo</Button></div>}
      </div>)}
      {!idle && <div className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-xs text-muted"><Sparkles className="size-3.5 animate-pulse text-brand-600" /><span dir="auto">{builder.progress}</span></div>}
      <div ref={end} className="scroll-mb-48" />
    </div>
    <form className="sticky bottom-0 -mx-4 -mb-4 border-t border-line bg-surface p-4" onSubmit={(event) => { event.preventDefault(); send(text); }}>
      <Textarea autoFocus dir="auto" aria-label="Describe the workflow" rows={3} maxLength={4000} value={text} disabled={disabled} placeholder={blank ? 'What should this workflow do?' : 'What should change?'} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(text); } }} />
      <div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] text-faint">Your workspace’s privacy rules apply</span>{idle ? <Button type="submit" size="sm" disabled={disabled || !text.trim()}><ArrowUp />Build</Button> : <Button size="sm" variant="secondary" onClick={builder.stop}>Stop</Button>}</div>
    </form>
  </div>;
}
