import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // No asset is inlined as a data: URI, so the CSP never needs `data:` sources.
  build: { assetsInlineLimit: 0 },
});
