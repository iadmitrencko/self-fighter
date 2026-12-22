import { relative } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';

/*
 * In tests a picture of the game is only its address. Vitest reads every module it caches to hash
 * its text, and the owner's pictures weigh megabytes of WebP, so they come as virtual modules it
 * never reads. Vitest also keeps a module with a glob as it was, so the glob would miss a picture
 * added later; it skips such modules only when the glob has no type argument, so this skips the rest.
 */
function pictures(): Plugin {
  const prefix = '\0picture:';
  let root = '';

  return {
    name: 'self-fighter:pictures',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
    },
    configureVitest({ defineCacheKeyGenerator }) {
      defineCacheKeyGenerator(({ sourceCode }) => (sourceCode.includes('import.meta.glob') ? false : undefined));
    },
    async resolveId(source, importer, options) {
      if (!source.endsWith('.webp')) {
        return null;
      }
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });

      return resolved === null ? null : `${prefix}${resolved.id}`;
    },
    load(id) {
      return id.startsWith(prefix) ? `export default ${JSON.stringify(`/${relative(root, id.slice(prefix.length))}`)};` : null;
    },
  };
}

export default defineConfig({
  plugins: [react(), pictures()],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/app/testing/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/domain/testing/**', 'src/app/testing/**', 'src/app/kozak/main.tsx'],
      reporter: ['text'],
      thresholds: {
        // The rules that decide who wins must be fully covered (§17.3 of the specification).
        'src/domain/**': { branches: 100, functions: 100, lines: 100, statements: 100 },
      },
    },
  },
});
