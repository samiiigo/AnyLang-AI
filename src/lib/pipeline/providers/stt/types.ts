export interface SttProvider {
  connect(opts: { language: string; apiKey: string }): Promise<void>;
  sendAudio(chunk: ArrayBuffer): void;
  onPartial(cb: (text: string) => void): void;
  onFinal(cb: (text: string) => void): void;
  close(): void;
}
