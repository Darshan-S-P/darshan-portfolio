import { defineConfig } from 'vite';

// './' keeps every asset path relative, so the build works on GitHub Pages
// (username.github.io/repo-name/), on a custom domain, or opened from any folder.
export default defineConfig({
  base: './',
  // three.js alone is about 600 kB minified (185 kB gzipped), which is fine here.
  build: { chunkSizeWarningLimit: 800 },
});
