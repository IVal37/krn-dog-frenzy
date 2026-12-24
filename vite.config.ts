import { defineConfig } from 'vite';

// Relative paths let the built game run from any folder. Fonts stay as files
// so the browser only downloads the Korean glyphs it needs.
export default defineConfig({ base: './', build: { assetsInlineLimit: 0 } });
