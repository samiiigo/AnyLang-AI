import type {
  BackgroundRequest,
  BackgroundResponse,
  OffscreenRequest,
  OffscreenResponse,
} from './types';

export async function sendToBackground(
  message: BackgroundRequest,
): Promise<BackgroundResponse> {
  return browser.runtime.sendMessage(message) as Promise<BackgroundResponse>;
}

export async function sendToOffscreen(
  message: OffscreenRequest,
): Promise<OffscreenResponse> {
  return browser.runtime.sendMessage(message) as Promise<OffscreenResponse>;
}
