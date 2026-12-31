import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.pw.ts',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: 'http://127.0.0.1:4183',
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4183 --strictPort',
    port: 4183,
  },
})
