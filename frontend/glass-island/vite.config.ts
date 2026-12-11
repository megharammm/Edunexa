import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Builds one IIFE bundle the static pages load directly:
//   frontend/static/assets/glass-island.js + glass-island.css
// No dev server in production: `bun run build` after editing src/.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // React/UI-SDK read process.env.NODE_ENV; there is no process in a page.
  define: {
    'process.env.NODE_ENV': '"production"',
    global: 'window',
  },
  build: {
    outDir: resolve(__dirname, '../static/assets'),
    emptyOutDir: false,
    cssFileName: 'glass-island',
    lib: {
      entry: resolve(__dirname, 'src/island.tsx'),
      name: 'GlassIsland',
      formats: ['iife'],
      fileName: () => 'glass-island.js',
    },
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
})