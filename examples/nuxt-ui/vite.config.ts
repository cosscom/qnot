import ui from '@nuxt/ui/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    vue(),
    // Bundle the icons the app uses (from @iconify-json/lucide) instead of fetching them at runtime.
    ui({ icon: { clientBundle: { scan: true } } }),
  ],
});
