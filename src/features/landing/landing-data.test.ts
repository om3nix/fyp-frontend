// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { chainHashes, LOG, READERS } from './landing-data';

describe('landing page demos', () => {
  it('breaks every seal from the altered record onwards, and none before it', async () => {
    const stored = await chainHashes(LOG);
    const altered = await chainHashes(LOG.map((record, i) => (i === 2 ? { ...record, action: 'something else' } : record)));
    expect(stored.map((hash, i) => hash === altered[i])).toEqual([true, true, false, false, false]);
  });

  it('shows payroll only to the people the product shows it to', () => {
    const allowed = READERS.filter((reader) => reader.passage.includes('salary')).map((reader) => reader.role);
    expect(allowed).toEqual(['HR manager', 'Owner']);
  });
});
