import { defineConfig } from 'vitest/config';

/**
 * Configuration Vite (bundling) et Vitest (tests).
 *
 * `environment: 'jsdom'` fournit un DOM simulé à l'ensemble des tests : le framework
 * manipulant directement l'API DOM, la quasi-totalité des suites en a besoin.
 */
export default defineConfig({
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.ts'],
    },
});
