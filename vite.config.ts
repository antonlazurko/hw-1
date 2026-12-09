import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // GitHub Pages serves the site from https://antonlazurko.github.io/hw-1/.
  // Dev server and Vitest (command === 'serve') stay on '/'.
  base: command === 'build' ? '/hw-1/' : '/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/__tests__/setup.ts'],
    include: ['src/__tests__/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/__tests__/**'],
      reporter: ['text', 'html'],
      thresholds: { lines: 85 },
    },
  },
}))
