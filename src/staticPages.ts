import { PLUGINS } from "./data/marketplace";

/**
 * **The pages a static build writes** (`yarn build:static`,
 * `.claude/rules/static-pages.md`) — the one list. Each source gives
 * unprefixed app paths; every path is rendered in every language.
 */
export const STATIC_PAGE_SOURCES: readonly (() => readonly string[])[] = [
  // The marketplace's front page and the plugins.
  () => ["/", "/plugins"],
  // A page per plugin, and one per skill of each.
  () => PLUGINS.flatMap((plugin) => [`/plugins/${plugin.name}`, ...plugin.skills.map((skill) => `/plugins/${plugin.name}/skills/${skill.name}`)]),
];

/** Every page the static build writes, each once, in the list's order. */
export const staticPagePaths = (): string[] => [...new Set(STATIC_PAGE_SOURCES.flatMap((source) => source()))];
