import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: {
    // No asset is inlined as a data: URI, so the CSP never needs `data:` sources.
    assetsInlineLimit: 0,
    // The component gallery is a second HTML entry that only the `gallery` mode builds.
    outDir: mode === 'gallery' ? 'dist-gallery' : 'dist',
    // The gallery build writes a manifest so scripts/check-sizes.mjs can find the lazy map chunk.
    manifest: mode === 'gallery',
    rollupOptions: mode === 'gallery' ? { input: { main: 'index.html', gallery: 'gallery.html', map: 'map.html', 'bix-companion': 'bix-companion.html', stickers: 'stickers.html' } } : {},
  },
}));
