import { describe, expect, it } from 'vitest';
import { buildFrames, stepSummary, withAgentIds } from './build-steps';
import type { WorkflowGraph } from './types';

const starter: WorkflowGraph = {
  schemaVersion: 1,
  nodes: [
    { id: 'trigger', type: 'trigger', position: { x: 0, y: 0 }, data: {} },
    { id: 'output', type: 'output', position: { x: 320, y: 0 }, data: {} },
  ],
  edges: [{ id: 'old', source: 'trigger', target: 'output' }],
};
const target: WorkflowGraph = {
  schemaVersion: 1,
  nodes: [
    { id: 'trigger', type: 'trigger', position: { x: 0, y: 0 }, data: {} },
    { id: 'output', type: 'output', position: { x: 960, y: 0 }, data: { value: '{{nodes.write.output}}' } },
    { id: 'write', type: 'agent', label: 'Write', position: { x: 640, y: 0 }, data: { agentId: 'new-1', prompt: 'Write it' } },
    { id: 'sort', type: 'agent', position: { x: 320, y: 0 }, data: { agentId: 'real', prompt: 'Sort it' } },
  ],
  edges: [
    { id: 'c', source: 'write', target: 'output' },
    { id: 'a', source: 'trigger', target: 'sort' },
    { id: 'b', source: 'sort', target: 'write' },
  ],
};

describe('drawing a workflow step by step', () => {
  const frames = buildFrames(starter, target);

  it('ends at exactly the requested graph', () => {
    expect(frames.at(-1)!.graph).toEqual(target);
  });

  it('places steps in the order a run reaches them, each filled in before the next', () => {
    expect(frames.filter((frame) => frame.nodeId).map((frame) => `${frame.kind} ${frame.nodeId}`)).toEqual(['add sort', 'fill sort', 'add write', 'fill write', 'fill output']);
  });

  it('never draws a connection to a step that is not there yet', () => {
    for (const { graph } of frames) {
      const ids = new Set(graph.nodes.map((node) => node.id));
      for (const edge of graph.edges) expect(ids.has(edge.source) && ids.has(edge.target)).toBe(true);
    }
    expect(frames[0].graph.edges).toEqual([]);
  });

  it('removes what is not wanted, and does nothing when nothing changed', () => {
    const back = buildFrames(target, starter);
    expect(back[0]).toMatchObject({ kind: 'clear', text: 'Removing 2 steps' });
    expect(back.at(-1)!.graph).toEqual(starter);
    expect(buildFrames(target, target)).toEqual([]);
  });

  it('does not touch the graphs it was given', () => {
    const before = JSON.stringify([starter, target]);
    buildFrames(starter, target);
    expect(JSON.stringify([starter, target])).toBe(before);
  });

  it('puts created agents in place of their stand-ins', () => {
    const graph = withAgentIds(target, new Map([['new-1', 'created']]));
    expect(graph.nodes.map((node) => node.data.agentId)).toEqual([undefined, undefined, 'created', 'real']);
  });

  it('describes a step on one line', () => {
    expect(stepSummary({ id: 't', type: 'tool', data: { arguments: { to: 'a', n: 2 } } })).toBe('to: a · n: 2');
  });
});
