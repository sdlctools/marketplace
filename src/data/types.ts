/*
  **The marketplace's shape**: what `scripts/sync-marketplace.ts` reads from
  the pinned repository (and the site's own words from `content/`) and writes
  into `src/generated/marketplace.ts`, which the app imports. Types only: the
  sync script (Node) and the app (Vite) both import this file.
*/

/** A feature of a skill, for "What it does". */
export type SkillFeature = { title: string; text: string };

/** The site's own words about a skill (`content/skills/<plugin>/<skill>.yaml`), not the repository's. */
export type SkillWords = {
  /** One line: what it does. */
  tagline: string;
  /** "What it does": exactly three. */
  features: readonly SkillFeature[];
  /** A prompt to try, after installing. */
  tryPrompt: string;
};

export type MarketplaceSkill = {
  /** The frontmatter's `name`, which is also its folder's: `/plugins/<plugin>/skills/<name>`. */
  name: string;
  /** The plugin it ships in. */
  plugin: string;
  /** Its `SKILL.md`, as a path in the repository (`plugins/stack/skills/survey/SKILL.md`). */
  path: string;
  /** The frontmatter's `description`, as written ("" when it has none). */
  description: string;
  /** What a user types to start it: `/<plugin>:<name>`. */
  invocation: string;
  /** `argument-hint` from the frontmatter, when it has one. */
  argumentHint?: string;
  /** Whether Claude may start it on its own (`disable-model-invocation` not set). */
  modelInvocable: boolean;
  /** The whole `SKILL.md`, frontmatter included. */
  skillMd: string;
  /** The site's words about it, when `content/` has them. */
  words?: SkillWords;
  /** Its recorded session, a path under `content/` (`sessions/<plugin>/<skill>.jsonl`), when it has one. */
  session?: string;
};

export type MarketplacePlugin = {
  /** Its name in the marketplace, and its address: `/plugins/<name>`. */
  name: string;
  /** Its folder in the repository (`plugins/stack`). */
  path: string;
  /** Its entry in `.claude-plugin/marketplace.json`, as written. */
  listing: { description: string; version?: string; category?: string; keywords: readonly string[] };
  /** Its own `.claude-plugin/plugin.json`, as written. */
  manifest: { version?: string; description?: string; license?: string; author?: string; homepage?: string; keywords: readonly string[] };
  /** Its `README.md` (a path in the repository and the text, as written), when it has one. */
  readme?: { path: string; text: string };
  /** The site's one line about it (`content/plugins/<name>.yaml`), when `content/` has one. */
  tagline?: string;
  skills: readonly MarketplaceSkill[];
};

export type Marketplace = {
  /** `.claude-plugin/marketplace.json`'s `name`: what `/plugin install <plugin>@<name>` names. */
  name: string;
  description: string;
  owner: string;
  /** Where it is read from (`marketplace.config.json`): `owner/repo` on GitHub, and the pinned ref (a release tag). */
  repo: string;
  ref: string;
  /** The published documentation. */
  docsUrl: string;
  plugins: readonly MarketplacePlugin[];
};
