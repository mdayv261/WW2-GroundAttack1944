import { defineConfig } from 'vite';

// Vite serves the game in development and builds it for release.
// GitHub Pages serves the game at https://mdayv261.github.io/WW2-GroundAttack1944/, so the
// release build (and `vite preview`) live under that folder. The dev server stays at the root.
// The "test" block configures Vitest, which runs in plain Node: physics, weapons, AI and map
// processing never touch the browser page.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/WW2-GroundAttack1944/' : '/',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // The validation and handling tests run the full solver and minutes of simulated flight.
    testTimeout: 120000,
  },
}));
