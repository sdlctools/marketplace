import { MARKETPLACE } from "../generated/marketplace";
import type { Marketplace, MarketplacePlugin, MarketplaceSkill } from "./types";

export type { Marketplace, MarketplacePlugin, MarketplaceSkill, SkillFeature, SkillWords } from "./types";

/*
  **The marketplace the site shows** — `src/generated/marketplace.ts`, written
  by `yarn sync` from the pinned repository and `content/` (README.md, "The
  data"), and what the screens ask of it. Nothing here fetches: the data is
  part of the build.
*/

export const marketplace: Marketplace = MARKETPLACE;
export const PLUGINS: readonly MarketplacePlugin[] = MARKETPLACE.plugins;

export const pluginByName = (name: string): MarketplacePlugin | undefined => PLUGINS.find((plugin) => plugin.name === name);

export const skillOf = (plugin: MarketplacePlugin | undefined, name: string): MarketplaceSkill | undefined =>
  plugin?.skills.find((skill) => skill.name === name);

/** Every skill of every plugin, in the marketplace's order. */
export const ALL_SKILLS: readonly MarketplaceSkill[] = PLUGINS.flatMap((plugin) => plugin.skills);

export const pluginPath = (plugin: Pick<MarketplacePlugin, "name">): string => `/plugins/${plugin.name}`;
export const skillPath = (skill: Pick<MarketplaceSkill, "plugin" | "name">): string => `/plugins/${skill.plugin}/skills/${skill.name}`;

/** A release tag's version: `v0.11.0` → `0.11.0`; none for a ref that isn't a version (a branch, a commit). */
export const versionOfTag = (ref: string): string | undefined => (/^v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(ref) ? ref.replace(/^v/, "") : undefined);

/**
 * The version a plugin is shown with: its own manifest's, as written, else the marketplace's listing's, else the
 * pinned release tag's (from v0.11.0 the manifests name none: "the version lives only in the tag").
 */
export const pluginVersion = (plugin: MarketplacePlugin): string | undefined => plugin.manifest.version ?? plugin.listing.version ?? versionOfTag(MARKETPLACE.ref);

/** The first sentence of a text — a description's, for a line where the site has no words of its own. */
export const firstSentence = (text: string): string => {
  const match = /^[\s\S]*?[.!?](?=\s|$)/.exec(text.trim());
  return (match?.[0] ?? text).trim();
};

/** One line about a plugin: the site's tagline, else its listing's description. */
export const pluginTagline = (plugin: MarketplacePlugin): string => plugin.tagline ?? plugin.listing.description;

/** One line about a skill: the site's tagline, else its description's first sentence. */
export const skillTagline = (skill: MarketplaceSkill): string => skill.words?.tagline ?? firstSentence(skill.description);

/** What a reader types in Claude Code: add the marketplace, install a plugin from it. */
export const addMarketplaceCommand = `/plugin marketplace add ${MARKETPLACE.repo}`;
export const installCommand = (plugin: Pick<MarketplacePlugin, "name">): string => `/plugin install ${plugin.name}@${MARKETPLACE.name}`;

/** A file or folder of the repository on GitHub, at the pinned ref. */
export const repoUrl = (path = ""): string =>
  path === "" ? `https://github.com/${MARKETPLACE.repo}/tree/${MARKETPLACE.ref}` : `https://github.com/${MARKETPLACE.repo}/blob/${MARKETPLACE.ref}/${path}`;

/** The pinned release's page on GitHub. */
export const releaseUrl = `https://github.com/${MARKETPLACE.repo}/releases/tag/${MARKETPLACE.ref}`;

/** Every category the listings name, in the order they first appear. */
export const PLUGIN_CATEGORIES: readonly string[] = [...new Set(PLUGINS.flatMap((plugin) => plugin.listing.category ?? []))];

/** Every keyword the listings name, in the order they first appear. */
export const PLUGIN_KEYWORDS: readonly string[] = [...new Set(PLUGINS.flatMap((plugin) => plugin.listing.keywords))];

export type PluginFilter = { query: string; categories: readonly string[]; keywords: readonly string[] };

export const NO_PLUGIN_FILTER: PluginFilter = { query: "", categories: [], keywords: [] };

/**
 * The plugins a filter keeps, by name: any of the categories, every keyword,
 * and the query anywhere in the name, the words, the keywords or a skill's name.
 */
export const filterPlugins = (plugins: readonly MarketplacePlugin[], filter: PluginFilter): MarketplacePlugin[] => {
  const query = filter.query.trim().toLowerCase();
  return plugins
    .filter(
      (plugin) =>
        (filter.categories.length === 0 || (plugin.listing.category !== undefined && filter.categories.includes(plugin.listing.category))) &&
        filter.keywords.every((keyword) => plugin.listing.keywords.includes(keyword)) &&
        (query === "" ||
          [plugin.name, pluginTagline(plugin), plugin.listing.description, ...plugin.listing.keywords, ...plugin.skills.map((skill) => skill.name)]
            .join(" ")
            .toLowerCase()
            .includes(query)),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
};
