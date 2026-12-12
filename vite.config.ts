import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run dev` serves the UI only. Use `vercel dev` to run the /api functions too.
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist' },
});
