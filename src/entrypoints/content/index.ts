import type { SubtitlePayload } from '@/lib/messaging/types';

const OVERLAY_ID = 'anylang-ai-subtitle-root';

function ensureOverlay(): HTMLElement {
  let root = document.getElementById(OVERLAY_ID);
  if (root) return root;

  root = document.createElement('div');
  root.id = OVERLAY_ID;
  Object.assign(root.style, {
    position: 'fixed',
    left: '50%',
    bottom: '8%',
    transform: 'translateX(-50%)',
    zIndex: '2147483646',
    maxWidth: '80vw',
    padding: '12px 20px',
    borderRadius: '8px',
    background: 'rgba(0, 0, 0, 0.82)',
    color: '#f8fafc',
    fontFamily: 'system-ui, sans-serif',
    fontSize: '18px',
    lineHeight: '1.45',
    textAlign: 'center',
    pointerEvents: 'none',
    boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
    display: 'none',
  });

  const translated = document.createElement('div');
  translated.className = 'anylang-translated';
  translated.style.fontWeight = '600';

  const source = document.createElement('div');
  source.className = 'anylang-source';
  source.style.fontSize = '13px';
  source.style.opacity = '0.75';
  source.style.marginTop = '6px';

  root.append(translated, source);
  document.documentElement.append(root);
  return root;
}

function updateOverlay(subtitle: SubtitlePayload): void {
  const root = ensureOverlay();
  if (!subtitle.visible || !subtitle.translatedText) {
    root.style.display = 'none';
    return;
  }

  const translatedEl = root.querySelector('.anylang-translated');
  const sourceEl = root.querySelector('.anylang-source') as HTMLElement | null;
  if (translatedEl) translatedEl.textContent = subtitle.translatedText;
  if (sourceEl) {
    sourceEl.textContent = subtitle.sourceText;
    sourceEl.style.display = subtitle.sourceText ? 'block' : 'none';
  }
  root.style.opacity = subtitle.isPartial ? '0.85' : '1';
  root.style.display = 'block';
}

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  main() {
    browser.runtime.onMessage.addListener((msg: unknown) => {
      const message = msg as { type?: string; subtitle?: SubtitlePayload };
      if (message.type === 'SUBTITLE_UPDATE' && message.subtitle) {
        updateOverlay(message.subtitle);
      }
    });
  },
});
