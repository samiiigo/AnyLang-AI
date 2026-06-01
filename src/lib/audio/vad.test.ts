import { describe, expect, it } from 'vitest';
import { computeRms, isSpeech } from './vad';

describe('vad', () => {
  it('detects silence vs speech by RMS', () => {
    const silent = new Float32Array(512).fill(0);
    const loud = new Float32Array(512).fill(0.1);
    expect(isSpeech(silent)).toBe(false);
    expect(isSpeech(loud)).toBe(true);
    expect(computeRms(silent)).toBe(0);
  });
});
