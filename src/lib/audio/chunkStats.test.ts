import { describe, expect, it } from 'vitest';
import { accumulateChunkStats } from './chunkStats';

describe('accumulateChunkStats', () => {
  it('adds chunk byte length and increments count', () => {
    const chunk = new ArrayBuffer(100);
    const result = accumulateChunkStats(50, 2, chunk);
    expect(result.bytesCaptured).toBe(150);
    expect(result.chunkCount).toBe(3);
  });
});
