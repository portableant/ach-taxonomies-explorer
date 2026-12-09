import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Avoid Vitest's local-pkg parent-directory walk when jsdom is already installed locally.
process.env.VITEST_SKIP_INSTALL_CHECKS ??= '1';

export default defineConfig({
  plugins: [
    {
      name: 'vitest-virtual-chrono-css',
      resolveId(id) {
        if (id === 'virtual:chrono-manifest-css') return '\0virtual:chrono-manifest-css';
        return null;
      },
      load(id) {
        if (id === '\0virtual:chrono-manifest-css') {
          return 'export default "@property --tw-border-style{syntax:\\"*\\";inherits:false;initial-value:solid}.chrono-manifest-root{display:flex}";';
        }
        return null;
      },
    },
    react({
      babel: {
        browserslistConfigFile: false,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.{js,mjs}'],
    exclude: ['node_modules', 'dist', 'docs'],
  },
});
