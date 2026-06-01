import { float32ToInt16Buffer } from './pcm';
import { isSpeech } from './vad';

export type PcmChunkHandler = (chunk: ArrayBuffer, hasSpeech: boolean) => void;

const CAPTURE_SAMPLE_RATE = 16000;
const PROCESSOR_BUFFER_SIZE = 4096;

/**
 * Captures tab audio, routes to speakers (RTD §4.2), streams 16 kHz PCM chunks.
 */
export class TabAudioCapture {
  private audioCtx: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private stream: MediaStream | null = null;
  private onChunk: PcmChunkHandler | null = null;

  async start(streamId: string, onChunk: PcmChunkHandler): Promise<void> {
    this.stop();
    this.onChunk = onChunk;

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId,
        },
      } as MediaTrackConstraints,
      video: false,
    });

    this.audioCtx = new AudioContext({ sampleRate: CAPTURE_SAMPLE_RATE });
    await this.audioCtx.resume();

    this.sourceNode = this.audioCtx.createMediaStreamSource(this.stream);

    // Hear original tab audio while capturing (bypass Chrome silence)
    this.sourceNode.connect(this.audioCtx.destination);

    this.processorNode = this.audioCtx.createScriptProcessor(
      PROCESSOR_BUFFER_SIZE,
      1,
      1,
    );
    this.sourceNode.connect(this.processorNode);
    // ScriptProcessor must be connected to destination to run
    this.processorNode.connect(this.audioCtx.destination);

    this.processorNode.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input.length);
      copy.set(input);
      const speech = isSpeech(copy);
      const pcm = float32ToInt16Buffer(copy);
      this.onChunk?.(pcm, speech);
    };
  }

  stop(): void {
    this.processorNode?.disconnect();
    this.sourceNode?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.audioCtx?.close();

    this.processorNode = null;
    this.sourceNode = null;
    this.stream = null;
    this.audioCtx = null;
    this.onChunk = null;
  }
}
