/** The app's version, from `package.json` — defined by `vite.config.ts`. */
declare const __APP_VERSION__: string;

/** The app's own `import.meta.env` variables (Vite's `ImportMetaEnv`, augmented). */
interface ImportMetaEnv {
  /**
   * The site's address — `https://example.org` — for every absolute URL in a
   * page's head: the canonical, `og:url`, the `hreflang` alternates, the share
   * image; and for `sitemap.xml` / `robots.txt` in `yarn build:static`. The
   * path comes from `BASE_PATH`. Unset, those tags are left out
   * (`.claude/rules/static-pages.md`).
   */
  readonly VITE_SITE_URL?: string;
}
