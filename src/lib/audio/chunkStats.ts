export function accumulateChunkStats(
  currentBytes: number,
  currentCount: number,
  chunk: ArrayBuffer,
): { bytesCaptured: number; chunkCount: number } {
  return {
    bytesCaptured: currentBytes + chunk.byteLength,
    chunkCount: currentCount + 1,
  };
}
