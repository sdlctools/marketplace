import { describe, expect, it } from "vitest";
import { matchRoutes, type RouteObject } from "react-router";

import { appRoutes } from "./routes";
import { ALL_SKILLS, PLUGINS } from "./data/marketplace";
import { navItems } from "./views/main/navItems";
import { titleKeyOf } from "./views/main/routeHandle";

/** Every route, flattened with its path. */
const flatten = (routes: readonly RouteObject[]): RouteObject[] =>
  routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);

describe("the route table", () => {
  it("names every screen route in its handle", () => {
    // A layout (the shell, `FullPageLayout`) is a route with children; every other route with an element is a screen.
    const screens = flatten(appRoutes).filter((route) => route.element !== undefined && route.children === undefined);
    for (const route of screens) {
      expect((route.handle as { title?: string } | undefined)?.title, route.path ?? "index").toMatch(/^pages\./);
    }
  });

  it("answers every sidebar entry with its own route, not the not-found one", () => {
    for (const { to } of navItems()) {
      const matches = matchRoutes(appRoutes, to) ?? [];
      const leaf = matches[matches.length - 1];
      expect(leaf?.route.path, to).not.toBe("*");
      expect(titleKeyOf(matches.map((match) => ({ ...match, handle: match.route.handle }) as never)), to).toBeDefined();
    }
  });

  it("serves the marketplace at the front, the plugins, each plugin's page and each skill's, each by its own route", () => {
    expect((matchRoutes(appRoutes, "/") ?? []).at(-1)?.route.index).toBe(true);
    expect((matchRoutes(appRoutes, "/plugins") ?? []).at(-1)?.route.path).toBe("/plugins");
    for (const plugin of PLUGINS) expect((matchRoutes(appRoutes, `/plugins/${plugin.name}`) ?? []).at(-1)?.route.path).toBe("/plugins/:plugin");
    for (const skill of ALL_SKILLS) {
      expect((matchRoutes(appRoutes, `/plugins/${skill.plugin}/skills/${skill.name}`) ?? []).at(-1)?.route.path).toBe("/plugins/:plugin/skills/:skill");
    }
    expect((matchRoutes(appRoutes, "/plugins/nope/skills/nope") ?? []).at(-1)?.route.path).toBe("/plugins/:plugin/skills/:skill");
  });

  it("ends on the not-found catch-all", () => {
    const children = appRoutes[0].children ?? [];
    expect(children[children.length - 1].path).toBe("*");
  });
});
