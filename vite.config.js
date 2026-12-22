import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base ensures GitHub Pages subpaths (/synapsemd/) and offline builds work cleanly.
export default defineConfig({
  base: './',
  plugins: [react()],
});
