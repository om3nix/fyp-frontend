import { defaultNodeData } from './graph';
import type { GraphEdge, GraphNode, WorkflowGraph } from './types';

/** One visible change to the canvas while the AI builder draws. */
export interface BuildFrame {
  kind: 'clear' | 'arrange' | 'add' | 'fill' | 'connect';
  graph: WorkflowGraph;
  nodeId?: string;
  edgeId?: string;
  /** What is happening, for the progress line. */
  text: string;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const nameOf = (node: GraphNode) => node.label || node.id;

/** Steps in the order a run reaches them, so the drawing reads like the workflow. */
function inRunOrder(graph: WorkflowGraph): GraphNode[] {
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  const order: GraphNode[] = [];
  const seen = new Set<string>();
  const queue = graph.nodes.filter((node) => node.type === 'trigger').map((node) => node.id);
  const drain = () => {
    while (queue.length > 0) {
      const id = queue.shift()!;
      const node = byId.get(id);
      if (!node || seen.has(id)) continue;
      seen.add(id);
      order.push(node);
      for (const edge of graph.edges) if (edge.source === id) queue.push(edge.target);
    }
  };
  drain();
  for (const node of graph.nodes) { queue.push(node.id); drain(); }
  // The result comes last even when a short branch reaches it early.
  return [...order.filter((node) => node.type !== 'output'), ...order.filter((node) => node.type === 'output')];
}

/**
 * The canvas from `from` to `to`, one change at a time: what goes away, where
 * things move, then each step placed, filled in and connected. The last frame
 * is exactly `to`.
 */
export function buildFrames(from: WorkflowGraph, to: WorkflowGraph): BuildFrame[] {
  const frames: BuildFrame[] = [];
  const target = new Map(to.nodes.map((node) => [node.id, node]));
  const keeps = (edge: GraphEdge) => to.edges.some((item) => same(item, edge));

  let nodes = from.nodes.filter((node) => target.get(node.id)?.type === node.type);
  let edges = from.edges.filter((edge) => keeps(edge) && nodes.some((node) => node.id === edge.source) && nodes.some((node) => node.id === edge.target));
  const push = (kind: BuildFrame['kind'], text: string, at: { nodeId?: string; edgeId?: string } = {}) =>
    frames.push({ kind, text, ...at, graph: { schemaVersion: 1, nodes, edges } });

  const gone = from.nodes.length - nodes.length;
  if (gone > 0) push('clear', `Removing ${gone} step${gone === 1 ? '' : 's'}`);

  const arranged = nodes.map((node) => ({ ...node, position: target.get(node.id)!.position ?? node.position }));
  if (!same(arranged.map((node) => node.position), nodes.map((node) => node.position))) {
    nodes = arranged;
    push('arrange', 'Making room');
  }

  for (const node of inRunOrder(to)) {
    const present = nodes.find((item) => item.id === node.id);
    if (!present) {
      nodes = [...nodes, { ...node, data: defaultNodeData(node.type) }];
      push('add', `Adding “${nameOf(node)}”`, { nodeId: node.id });
    }
    if (!same(nodes.find((item) => item.id === node.id), node)) {
      nodes = nodes.map((item) => (item.id === node.id ? node : item));
      push('fill', `Filling in “${nameOf(node)}”`, { nodeId: node.id });
    }
    for (const edge of to.edges) {
      if (edges.some((item) => item.id === edge.id)) continue;
      const source = nodes.find((item) => item.id === edge.source);
      const end = nodes.find((item) => item.id === edge.target);
      if (!source || !end) continue;
      edges = [...edges, edge];
      push('connect', `Connecting “${nameOf(source)}” to “${nameOf(end)}”`, { edgeId: edge.id });
    }
  }
  // Same content, but in the order the server gave it.
  if (frames.length > 0) frames[frames.length - 1].graph = to;
  return frames;
}

/** How long each change stays on screen, in milliseconds. */
export const FRAME_MS: Record<BuildFrame['kind'], number> = { clear: 600, arrange: 600, add: 480, fill: 900, connect: 300 };

/** Swaps the assistant's stand-in agent ids for the agents just created. */
export function withAgentIds(graph: WorkflowGraph, ids: ReadonlyMap<string, string>): WorkflowGraph {
  return {
    ...graph,
    nodes: graph.nodes.map((node) => {
      const agentId = node.data.agentId;
      return typeof agentId === 'string' && ids.has(agentId) ? { ...node, data: { ...node.data, agentId: ids.get(agentId) } } : node;
    }),
  };
}

/** One line saying what a step was set up to do, shown on the card while it is filled in. */
export function stepSummary(node: GraphNode): string {
  const data = node.data;
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  switch (node.type) {
    case 'agent': return text(data.prompt);
    case 'tool': return Object.entries((data.arguments ?? {}) as Record<string, unknown>).map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`).join(' · ');
    case 'retrieval': return text(data.query);
    case 'condition': return ((data.rules ?? []) as Array<{ operator?: string; operand?: unknown }>).map((rule) => `${rule.operator?.replaceAll('_', ' ')} ${rule.operand ?? ''}`.trim()).join(' · ');
    case 'approval': return text(data.message);
    case 'supervisor': return text(data.goal);
    case 'output': return text(data.value) || 'The result of the last step';
    case 'trigger': return 'Starts with the text it is given';
  }
}
