import type { RouteObject } from "react-router";

import { DefaultLayout } from "./views/main/Layout";
import NotFoundMain from "./views/main/NotFoundMain";
import MarketplaceMain from "./views/marketplace/MarketplaceMain";
import PluginMain from "./views/marketplace/PluginMain";
import PluginsMain from "./views/marketplace/PluginsMain";
import SkillMain from "./views/marketplace/SkillMain";
import { pluginRouteMeta, skillRouteMeta } from "./views/marketplace/routeMeta";
import SettingsMain from "./views/settings/SettingsMain";

/**
 * **The Development section's routes** — dev-only (`yarn dev`), and this
 * array is the whole of the gate: the design gallery, every component of the
 * design system (`docs/design/README.md`) — one splat route, so moving between
 * its pages keeps the gallery (and its switches) mounted — and the theme
 * editor, which writes a theme's file (`design-system/themes/codegen.ts`).
 *
 * Each screen is loaded on demand through the route's own `lazy`, not a
 * static import: with `import.meta.env.DEV` replaced by `false` in a
 * production build there is no reference left, so no chunk is emitted.
 */
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "/dev/design/*",
        lazy: async () => ({ Component: (await import("./views/dev/design/DesignMain")).default }),
        // Arriving at the address itself, nothing to show for the frame the screen takes to load.
        hydrateFallbackElement: <></>,
        // A wide screen with a navigation of its own: it opens with the sidebar narrowed to its rail.
        handle: { title: "pages.designSystem", sidebar: "collapsed" },
      },
      {
        // The theme editor: every token of a theme against a live preview and the contrast report; saves by download.
        path: "/dev/theme-editor",
        lazy: async () => ({ Component: (await import("./views/dev/themeEditor/ThemeEditorMain")).default }),
        hydrateFallbackElement: <></>,
        // Three columns (sections, fields, preview): it opens with the sidebar narrowed to its rail.
        handle: { title: "pages.themeEditor", sidebar: "collapsed" },
      },
    ]
  : [];

/**
 * **The app's routes** — the shell and every screen behind it. Each screen's
 * route names it in its `handle` (`title`, a `pages.*` catalog key): the
 * shell makes the page title, the `main` landmark's name and the page's `h1`
 * of it (`views/main/routeHandle.ts`). `App.tsx` builds the browser router
 * over this; a test can build a memory router over the same table.
 *
 * A screen in the sidebar is also an entry in `views/main/navItems.ts`.
 *
 * The shell, with the not-found catch-all last among its children.
 * (A page with no sidebar would go on `FullPageLayout` beside it — no
 * shipped route does today.)
 */
export const appRoutes: RouteObject[] = [
  {
    path: "/",
    element: <DefaultLayout />,
    children: [
      // The marketplace (`views/marketplace/`, `src/data/marketplace.ts`): its front page, the plugins, a plugin's page
      // and a skill's. A plugin's and a skill's pages describe themselves to the head from the address (`meta`).
      { index: true, element: <MarketplaceMain />, handle: { title: "pages.marketplace" } },
      { path: "/plugins", element: <PluginsMain />, handle: { title: "pages.plugins" } },
      { path: "/plugins/:plugin", element: <PluginMain />, handle: { title: "pages.plugin", meta: pluginRouteMeta } },
      { path: "/plugins/:plugin/skills/:skill", element: <SkillMain />, handle: { title: "pages.skill", meta: skillRouteMeta } },
      // Settings: one tab per segment. `/settings` and an unknown tab land on the first.
      { path: "/settings", element: <SettingsMain />, handle: { title: "pages.settings" } },
      { path: "/settings/:tab", element: <SettingsMain />, handle: { title: "pages.settings" } },
      // The Development section — dev-only; see `devRoutes` above.
      ...devRoutes,
      // `index: false`: no canonical, and `noindex` (`views/main/DocumentHead.tsx`).
      { path: "*", element: <NotFoundMain />, handle: { title: "pages.notFound", meta: () => ({ index: false }) } },
    ],
  },
];
