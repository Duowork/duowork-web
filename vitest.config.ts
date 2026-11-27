import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // Rendering multi-page PDFs and reading them back can pass 5s when every
    // file runs at once; that's slow, not stuck.
    testTimeout: 20000,
  },
})
