// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { chainHashes, EXAMPLES, LOG } from './landing-data';

describe('landing page demos', () => {
  it('breaks every seal from the altered record onwards, and none before it', async () => {
    const stored = await chainHashes(LOG);
    const altered = await chainHashes(LOG.map((record, i) => (i === 2 ? { ...record, action: 'something else' } : record)));
    expect(stored.map((hash, i) => hash === altered[i])).toEqual([true, true, false, false, false]);
  });

  it('points every answer at a passage that exists, in a file type the product accepts', () => {
    for (const example of EXAMPLES) {
      expect(example.text[example.source], example.kind).toBeTruthy();
      expect(example.file).toMatch(/\.(pdf|docx|txt|md)$/);
    }
  });
});
