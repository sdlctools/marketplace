# sdlctools-marketplace

The web page of the **sdlctools** Claude Code plugin marketplace ([sdlctools/plugins](https://github.com/sdlctools/plugins)):
the marketplace, its plugins, each plugin's page and each skill's. Built from `skills-marketplace` (Vite + React 19 +
TypeScript, MUI 9, react-router 8, i18next): its shell, themes, languages (English and Hebrew, right-to-left), design
system and gallery kept; its Blog, hand-written catalog and the template blocks removed.

## The app

| View | Route | Screen |
| --- | --- | --- |
| The marketplace | `/` | `src/views/marketplace/MarketplaceMain.tsx` |
| The plugins | `/plugins` (`?q=…&category=…&keyword=…`) | `PluginsMain.tsx` |
| A plugin | `/plugins/:plugin` | `PluginMain.tsx` (its README drawn, links on GitHub at the pinned ref) |
| A skill | `/plugins/:plugin/skills/:skill` | `SkillMain.tsx` (its recorded session in a conversationjs terminal) |

The sidebar goes marketplace → plugins → skills (`views/main/navFolders.ts`, `navItems.ts`). Settings is the
header's gear; the design gallery (`/dev/design`) and theme editor are dev-only.

## The data

**Read from the marketplace repository at build time** — `.claude/rules/marketplace.md` is the whole story.
`marketplace.config.json` pins `sdlctools/plugins` at a release tag; `yarn sync` reads it (from `MARKETPLACE_DIR`, or
the tag's tarball, cached in `.cache/`) plus the site's own words in `content/`, and writes
`src/generated/marketplace.ts` (gitignored). It runs before `dev`, `build` and the tests, and fails loudly on a
malformed marketplace. Recorded sessions in `content/sessions/` are masked copies (`yarn sessions:mask`,
`docs/sessions-review.md`): never put an unmasked log there.

## Commands

Yarn classic (1.22); never `npm install` here. Node 24 (the scripts are TypeScript run by Node as is).

```bash
yarn              # install
yarn sync         # the marketplace → src/generated/ (MARKETPLACE_DIR=<checkout> for a local one)
yarn dev          # http://localhost:5176 (strictPort: 5173 and 5174 are other apps')
yarn test:run     # every test once (unit, ui, and scripts: the sync, in plain Node)
yarn lint         # oxlint
yarn build        # tsc -b, then vite build
yarn build:static # static HTML for every route, plugin and skill, in both languages (BASE_PATH, DEPLOY_TARGET=gh)
```

After each change, only its own tests (`yarn test:run <its test files>`, or `yarn test:run --changed`; the `pretest`
sync needs the plugins tarball, a warm `.cache/` or the network), then a local commit. The whole suite comes at the end
of the round, before a push: `yarn test:run`, `yarn lint` and `yarn build`. (The workspace's `AGENTS.md`, *Working*,
is the rule.) Push only when asked.

## Notes

- Storage keys are `marketplace.*` (`marketplace.language`, `marketplace.theme`, `marketplace.sidebar`).
- Plugins' and skills' names and words are data, shown as written (`dir="auto"`, names `dir="ltr"`); chrome is a key
  in both `src/locales/en.ts` and `he.ts` (Hebrew is typed as `typeof en`, so a missing key fails the build).
- Colours come from the theme; logical properties only (everything mirrors under RTL).
- Never read `~/.config/jira-sdlc/profiles/` or a `.jst/*.local.env`, and never commit `session-masks.local.yaml`.
