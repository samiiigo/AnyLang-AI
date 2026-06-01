import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';
import manifest from './config/manifest.json';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  alias: {
    '@': '/src',
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest,
});
