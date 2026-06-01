import { describe, expect, it } from 'vitest';
import { arrayBufferToBase64, base64ToArrayBuffer } from './base64';

describe('base64', () => {
  it('round-trips PCM bytes', () => {
    const original = new Int16Array([0, 1000, -1000, 32767, -32768]);
    const encoded = arrayBufferToBase64(original.buffer);
    const decoded = new Int16Array(base64ToArrayBuffer(encoded));
    expect(Array.from(decoded)).toEqual(Array.from(original));
  });
});
