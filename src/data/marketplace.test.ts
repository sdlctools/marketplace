import { describe, expect, it } from "vitest";

import {
  addMarketplaceCommand,
  ALL_SKILLS,
  filterPlugins,
  firstSentence,
  installCommand,
  marketplace,
  NO_PLUGIN_FILTER,
  pluginByName,
  PLUGIN_CATEGORIES,
  PLUGIN_KEYWORDS,
  PLUGINS,
  pluginVersion,
  versionOfTag,
  repoUrl,
  skillOf,
  skillPath,
  skillTagline,
} from "./marketplace";
import { hasSession } from "./sessions";

/*
  The data as `yarn sync` wrote it from the pinned release (marketplace.config.json) and content/:
  these hold the site to that release, so a new pin that changes them says so here.
*/

describe("the marketplace, as synced", () => {
  it("is sdlctools at the pinned release, with its two plugins and their skills — never _shared", () => {
    expect(marketplace).toMatchObject({ name: "sdlctools", repo: "sdlctools/plugins", ref: "v0.11.0", docsUrl: "https://sdlctools.github.io/plugins/" });
    expect(PLUGINS.map((plugin) => plugin.name)).toEqual(["jira-sdlc", "stack"]);
    expect(pluginByName("jira-sdlc")?.skills.map((skill) => skill.name)).toEqual([
      "handover",
      "jira-task-assigner",
      "jira-task-executor",
      "jira-task-qa",
      "jira-task-reviewer",
      "jst-install",
      "lead",
    ]);
    expect(pluginByName("stack")?.skills.map((skill) => skill.name)).toEqual(["build", "survey"]);
    expect(ALL_SKILLS.some((skill) => skill.name.startsWith("_"))).toBe(false);
  });

  it("shows each plugin's version: its manifests name none at v0.11.0, so the release tag's", () => {
    expect(pluginByName("jira-sdlc")?.manifest.version).toBeUndefined();
    expect(pluginByName("jira-sdlc")?.listing.version).toBeUndefined();
    expect(pluginVersion(pluginByName("jira-sdlc")!)).toBe("0.11.0");
    expect(pluginVersion(pluginByName("stack")!)).toBe("0.11.0");
  });

  it("reads a tag's version: v0.11.0 → 0.11.0, none for a branch or a commit", () => {
    expect(versionOfTag("v0.11.0")).toBe("0.11.0");
    expect(versionOfTag("1.2.3")).toBe("1.2.3");
    expect(versionOfTag("main")).toBeUndefined();
    expect(versionOfTag("eefd438")).toBeUndefined();
  });

  it("gives every skill its invocation and SKILL.md, and a session only where content/ has one, each in the build", () => {
    for (const skill of ALL_SKILLS) {
      expect(skill.invocation).toBe(`/${skill.plugin}:${skill.name}`);
      expect(skill.skillMd).toMatch(new RegExp(`^---\\n[\\s\\S]*?name: ${skill.name}\\n`));
      if (skill.session !== undefined) expect(hasSession(skill.session), skill.session).toBe(true);
    }
    expect(ALL_SKILLS.filter((skill) => skill.session !== undefined).map((skill) => `${skill.plugin}/${skill.name}`)).toEqual([
      "jira-sdlc/jira-task-assigner",
      "jira-sdlc/jira-task-executor",
      "jira-sdlc/jira-task-reviewer",
      "stack/build",
      "stack/survey",
    ]);
  });
});

describe("what the screens ask of it", () => {
  it("makes the commands and the addresses", () => {
    expect(addMarketplaceCommand).toBe("/plugin marketplace add sdlctools/plugins");
    expect(installCommand({ name: "stack" })).toBe("/plugin install stack@sdlctools");
    expect(skillPath({ plugin: "stack", name: "survey" })).toBe("/plugins/stack/skills/survey");
    expect(repoUrl("plugins/stack")).toBe("https://github.com/sdlctools/plugins/blob/v0.11.0/plugins/stack");
    expect(repoUrl()).toBe("https://github.com/sdlctools/plugins/tree/v0.11.0");
  });

  it("finds a skill of a plugin, and nothing for another plugin's or an unknown one", () => {
    expect(skillOf(pluginByName("stack"), "survey")?.invocation).toBe("/stack:survey");
    expect(skillOf(pluginByName("stack"), "lead")).toBeUndefined();
    expect(skillOf(undefined, "survey")).toBeUndefined();
  });

  it("takes a skill's line from the site's words, else its description's first sentence", () => {
    const skill = skillOf(pluginByName("stack"), "survey")!;
    expect(skillTagline(skill)).toBe(skill.words!.tagline);
    expect(skillTagline({ ...skill, words: undefined })).toBe(firstSentence(skill.description));
    expect(firstSentence("Does a thing. Then more.")).toBe("Does a thing.");
    expect(firstSentence("No full stop")).toBe("No full stop");
    expect(firstSentence("Reads stack.d/STACK.md first. Then builds.")).toBe("Reads stack.d/STACK.md first.");
  });

  it("filters the plugins by a query, any of the categories and every keyword, by name", () => {
    expect(filterPlugins(PLUGINS, NO_PLUGIN_FILTER).map((plugin) => plugin.name)).toEqual(["jira-sdlc", "stack"]);
    expect(filterPlugins(PLUGINS, { ...NO_PLUGIN_FILTER, query: "JIRA" }).map((plugin) => plugin.name)).toEqual(["jira-sdlc"]);
    // A skill's name finds its plugin.
    expect(filterPlugins(PLUGINS, { ...NO_PLUGIN_FILTER, query: "survey" }).map((plugin) => plugin.name)).toEqual(["stack"]);
    expect(filterPlugins(PLUGINS, { ...NO_PLUGIN_FILTER, keywords: ["git-worktree"] })).toHaveLength(2);
    expect(filterPlugins(PLUGINS, { ...NO_PLUGIN_FILTER, keywords: ["git-worktree", "instances"] }).map((plugin) => plugin.name)).toEqual(["stack"]);
    expect(filterPlugins(PLUGINS, { ...NO_PLUGIN_FILTER, categories: ["development-workflow"] })).toHaveLength(2);
    expect(filterPlugins(PLUGINS, { ...NO_PLUGIN_FILTER, query: "zzzz" })).toEqual([]);
    expect(PLUGIN_CATEGORIES).toEqual(["development-workflow"]);
    expect(PLUGIN_KEYWORDS).toContain("git-worktree");
  });
});
