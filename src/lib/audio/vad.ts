/**
 * Lightweight energy-based voice activity detection (RTD §3.4).
 * Suppresses streaming during silence to reduce API cost.
 */
export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.sqrt(sum / samples.length);
}

export function isSpeech(samples: Float32Array, threshold = 0.008): boolean {
  return computeRms(samples) >= threshold;
}
