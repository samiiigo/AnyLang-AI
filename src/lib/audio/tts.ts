/**
 * Browser TTS for dubbed playout until cloud TTS (Polly/Google) is wired (RTD Phase 1).
 */
export function speakTranslation(
  text: string,
  lang: string,
  onEnd?: () => void,
): void {
  if (!text.trim()) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 1.05;
  if (onEnd) utterance.onend = onEnd;
  speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  speechSynthesis.cancel();
}
