---
paths:
  - "scripts/sync-marketplace.ts"
  - "scripts/marketplace/**"
  - "scripts/mask-session.ts"
  - "marketplace.config.json"
  - "content/**"
  - "src/data/**"
  - "src/generated/**"
  - "src/views/marketplace/**"
  - "docs/sessions-review.md"
---

# The marketplace's data

Loaded when you work on what the site shows. The site has no catalog of its own: it shows the marketplace repository
(`sdlctools/plugins`) at one pinned release, plus a few words of its own.

## 1. Where it comes from

```text
marketplace.config.json   { repo, ref, docsUrl }: the pin (a release tag)
        │
yarn sync (scripts/sync-marketplace.ts → scripts/marketplace/sync.ts)
        │   MARKETPLACE_DIR set: that checkout, as it is   else: the ref's tarball from codeload.github.com,
        │                                                        unpacked once into .cache/marketplace/ (gitignored)
        │   reads .claude-plugin/marketplace.json, each plugin's .claude-plugin/plugin.json and README.md,
        │   each skills/<name>/SKILL.md (frontmatter: name = folder, description, disable-model-invocation, argument-hint);
        │   skills/_shared (any _ or . folder) is not a skill
        │   + content/plugins/<plugin>.yaml (tagline), content/skills/<plugin>/<skill>.yaml (tagline, 3 features,
        │     tryPrompt, session: sessions/<plugin>/<skill>.jsonl)
        ▼
src/generated/marketplace.ts (gitignored; `MARKETPLACE: Marketplace`, typed by src/data/types.ts, so tsc checks it)
        ▼
src/data/marketplace.ts (what screens use) · src/data/sessions.ts (the session logs, one lazy chunk each)
```

- **`yarn sync` runs first** in `dev`, `build` and every `test*` script (`pre*`). It fails loudly, listing every
  problem: a malformed manifest, a plugin source that isn't a folder of the repository, a skill with no frontmatter
  name (or one that isn't its folder's), words in `content/` for a plugin or skill the marketplace doesn't have, a
  feature list that isn't three, an unknown key, a missing session file.
- **Versions are shown as written.** The marketplace's version is the release tag (`ref`); a plugin's is its own
  `plugin.json`'s, else its listing's, else the tag's (from v0.11.0 the manifests name none); when the two manifests differ the sync warns and the plugin's page says both.
- **A README is drawn here** with its relative links and images rewritten to GitHub at the pinned ref
  (`lib/repoLinks.ts`, through `MarkdownText`'s `urlTransform`) and GitHub's heading ids (`headingIds`), so its
  own table of contents works.
- **The site's words** are short and plain, from the skill's own description and its plugin's README; a skill without
  a file renders from its frontmatter (its line is its description's first sentence; no features, prompt or session).

## 2. Moving the pin

Change `ref` in `marketplace.config.json`, `yarn sync`, then `yarn test:run`: `data/marketplace.test.ts` holds the
site to the pinned release (its plugins, skills, versions, sessions) and says what changed.

## 3. Recorded sessions

`content/sessions/<plugin>/<skill>.jsonl` are **masked copies** of real runs, made by
`yarn sessions:mask <log.jsonl> <plugin>/<skill>` (`scripts/mask-session.ts`, `@conversationjs/redact`): its secret
rules plus Atlassian tokens, Jira account and cloud ids, Gravatar hashes; emails; home folders as `~`; only what the
player reads; no thinking; and the private values in `session-masks.local.yaml` (gitignored; the shape is
`session-masks.example.yaml`). Never edit or move an original log. After masking, search the copy yourself and record
what you checked in `docs/sessions-review.md`; nothing is published before the user has reviewed it there.
