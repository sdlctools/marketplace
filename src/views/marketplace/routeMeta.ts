import type { UIMatch } from "react-router";

import { pluginByName, pluginTagline, skillOf, skillTagline } from "../../data/marketplace";
import type { PageMeta } from "../main/routeHandle";

/*
  What a plugin's or a skill's page is, from its address alone (`handle.meta`,
  `views/main/routeHandle.ts`): its name and its line for the head and link
  previews; an address that names nothing is not a page to index.
*/

export const pluginRouteMeta = (match: UIMatch): PageMeta => {
  const plugin = pluginByName(match.params.plugin ?? "");
  return plugin === undefined ? { index: false } : { title: plugin.name, description: pluginTagline(plugin) };
};

export const skillRouteMeta = (match: UIMatch): PageMeta => {
  const skill = skillOf(pluginByName(match.params.plugin ?? ""), match.params.skill ?? "");
  return skill === undefined ? { index: false } : { title: skill.name, description: skillTagline(skill) };
};
