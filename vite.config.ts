import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { searchForWorkspaceRoot } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'

const nodeModules = fileURLToPath(new URL('./node_modules', import.meta.url))

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

/**
 * `BASE_PATH` as Vite's `base` — the sub-path the site is served under
 * (`/my-app/` for a GitHub Pages project site), a slash at each end; unset or
 * empty, `/`. The router's basename and every asset URL follow it
 * (`src/lib/languagePath.ts`, `.claude/rules/static-pages.md`).
 */
const basePathOf = (value: string | undefined): string => {
  const trimmed = (value ?? '').trim().replace(/^\/+|\/+$/g, '')
  return trimmed === '' ? '/' : `/${trimmed}/`
}

// https://vite.dev/config/
export default defineConfig({
  base: basePathOf(process.env.BASE_PATH),
  plugins: [react()],
  // The footer's version (`src/globals.d.ts`). Vitest honours `define` too.
  define: { __APP_VERSION__: JSON.stringify(version) },
  /*
    Pre-bundle what every screen imports, not only what `index.html` reaches:
    the design gallery is a lazy, dev-only route, so without this its MUI
    imports are found on its first visit, Vite re-optimises, and that first
    load fails ("Outdated Optimize Dep") until a reload.
  */
  optimizeDeps: { entries: ["index.html", "src/**/*.tsx", "!src/**/*.test.tsx", "!src/test/**"] },
  /*
    The dev server (and Vitest) serve a `?url` import only from inside the
    workspace. `Flag`'s flags are `?url` imports out of `node_modules`; where
    `node_modules` is a link to another checkout's (a git worktree), its real
    path is outside, so it is allowed by name. In a plain clone it adds nothing.
  */
  server: {
    // 5173 and 5174 are other apps' on the author's machine: this one is 5176, and never another.
    port: 5176,
    strictPort: true,
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), ...(existsSync(nodeModules) ? [realpathSync(nodeModules)] : [])] },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    /*
      Vitest's default is 5 s per test; a screen rendered through the whole
      shell under full parallelism can come close on a loaded machine. A real
      hang still fails.
    */
    testTimeout: 20000,
    /*
      Three groups, split by file name and folder so no test moves to join one:
      - `unit`: every `*.test.ts` under `src/` — pure logic; none renders.
      - `ui`: every `*.test.tsx` — components and screens on jsdom (`yarn test:ui`).
      - `scripts`: the `*.test.ts` under `scripts/` — the marketplace sync — in
        plain Node, without the app's jsdom setup.
      `yarn test:unit` runs `unit` and `scripts`; `yarn test:run` runs all three
      once; `yarn test` watches.
    */
    projects: [
      { extends: true, test: { name: 'unit', include: ['src/**/*.test.ts'] } },
      { extends: true, test: { name: 'ui', include: ['src/**/*.test.tsx'] } },
      { test: { name: 'scripts', include: ['scripts/**/*.test.ts'], environment: 'node' } },
    ],
    exclude: [...configDefaults.exclude],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        // The bootstrap: nothing renders it, and a test that did would only be
        // asserting that React mounts.
        'src/main.tsx',
        // The static build's server entry: `yarn check:static-build` holds what it writes.
        'src/entry-server.tsx',
        // Type-only modules emit no runtime code, so v8 would score them 0%.
        'src/**/*.d.ts',
      ],
    },
  },
})
