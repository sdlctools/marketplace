# sdlctools-marketplace

The web page of the **sdlctools** Claude Code plugin marketplace,
[sdlctools/plugins](https://github.com/sdlctools/plugins): what it is and how to add it, its plugins
(`jira-sdlc`, `stack`), each plugin's page with its README, and each skill's page — its recorded session replayed
in a terminal by [conversationjs](https://github.com/sdlctools/conversationjs), what it does, its `SKILL.md`, and
how to use it. React 19 + TypeScript + Vite, MUI 9, react-router 8, i18next (English and Hebrew).

```bash
yarn            # install (Yarn classic, Node 24)
yarn dev        # http://localhost:5176 — runs `yarn sync` first
yarn test:run && yarn lint && yarn build
```

## The data

The site has no catalog of its own. `marketplace.config.json` pins the repository and a release tag:

```json
{ "repo": "sdlctools/plugins", "ref": "v0.11.0", "docsUrl": "https://sdlctools.github.io/plugins/" }
```

`yarn sync` (run before `dev`, `build` and the tests) reads that release — the tag's tarball from GitHub, no
credentials, cached in `.cache/` — or a local checkout when `MARKETPLACE_DIR` is set:

```bash
MARKETPLACE_DIR=../path/to/plugins yarn dev
```

It reads `.claude-plugin/marketplace.json`, each plugin's `plugin.json`, `README.md` and `skills/*/SKILL.md`, adds
the site's words from `content/`, checks everything, and writes `src/generated/marketplace.ts` (gitignored). A
malformed manifest, a skill with no frontmatter name, or words for a plugin or skill the marketplace doesn't have
stop it with every problem listed.

The marketplace's version shown is the release tag; each plugin's is its manifest's, as written.

## The site's words

`content/plugins/<plugin>.yaml` and `content/skills/<plugin>/<skill>.yaml`, edited by hand:

```yaml
tagline: One line about the skill.
features:                       # exactly three, for "What it does"
  - { title: …, text: … }
tryPrompt: /plugin:skill …
session: sessions/<plugin>/<skill>.jsonl   # optional: its recorded session
```

A plugin or skill without a file renders from the repository alone.

## Recorded sessions

`content/sessions/` holds masked copies of real runs, made with
`yarn sessions:mask <session.jsonl> <plugin>/<skill>` (`@conversationjs/redact`, plus the private values in a
gitignored `session-masks.local.yaml` — see `session-masks.example.yaml`). `docs/sessions-review.md` records what
was masked in each; review it before publishing.

## The static build

`yarn build:static` writes every page — the marketplace, the plugins, each plugin and each skill, in English and
Hebrew — as static HTML; `yarn check:static-build` checks it. For GitHub Pages:

```bash
BASE_PATH=/<repo>/ DEPLOY_TARGET=gh VITE_SITE_URL=https://<owner>.github.io yarn build:static
```

See `CLAUDE.md` and `.claude/rules/` for the app's notes.
