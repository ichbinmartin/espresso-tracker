import { defineConfig } from 'vitest/config';

// Dedicated Vitest config so the production `vite.config.ts` stays focused on
// the build. The React fast-refresh plugin isn't needed for tests, so JSX is
// compiled with esbuild's automatic runtime instead.
export default defineConfig({
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'react',
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Fallback env so any code that reads import.meta.env / process.env during
    // tests has sane values. Supabase is mocked in tests, so these are never
    // used to talk to a real backend.
    env: {
      VITE_SUPABASE_URL: 'http://localhost:54321',
      VITE_SUPABASE_ANON_KEY: 'test-anon-key',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/types/**',
        'src/test/**',
        'src/**/__mocks__/**',
        'src/**/*.test.{ts,tsx}',
        'src/vite-env.d.ts',
      ],
    },
  },
});
