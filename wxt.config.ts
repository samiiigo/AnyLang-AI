import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  alias: {
    '@': '/src',
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'AnyLang-AI',
    description:
      'Instantly translates any audio on your device into your language, in real time',
    permissions: [
      'storage',
      'tabCapture',
      'offscreen',
      'sidePanel',
      'activeTab',
    ],
    host_permissions: ['<all_urls>'],
    side_panel: {
      default_path: 'sidepanel.html',
    },
    action: {
      default_title: 'AnyLang-AI',
      default_popup: 'popup.html',
    },
    options_ui: {
      page: 'options.html',
      open_in_tab: true,
    },
  },
});
