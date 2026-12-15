import { defineConfig } from 'vite';

// Replace '/project-kaaba/' with '/<your-repo-name>/' if deploying to a project subpath,
// or set VITE_BASE_PATH in GitHub Actions / environment.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false
  }
});
