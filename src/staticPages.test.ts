import { describe, expect, it } from "vitest";
import { matchRoutes } from "react-router";

import { appRoutes } from "./routes";
import { ALL_SKILLS, PLUGINS } from "./data/marketplace";
import { staticPagePaths } from "./staticPages";

describe("staticPagePaths", () => {
  it("is the marketplace, the plugins, every plugin and every skill, each once", () => {
    const paths = staticPagePaths();
    expect(paths.slice(0, 2)).toEqual(["/", "/plugins"]);
    for (const plugin of PLUGINS) expect(paths).toContain(`/plugins/${plugin.name}`);
    for (const skill of ALL_SKILLS) expect(paths).toContain(`/plugins/${skill.plugin}/skills/${skill.name}`);
    expect(paths).toHaveLength(2 + PLUGINS.length + ALL_SKILLS.length);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("names only pages a route answers — never the not-found screen", () => {
    for (const path of staticPagePaths()) {
      const matches = matchRoutes(appRoutes, path) ?? [];
      expect(matches.at(-1)?.route.path, path).not.toBe("*");
    }
  });
});
