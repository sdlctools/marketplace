import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { frontmatterOf, readConfig, readMarketplace, renderModule, resolveSource, syncMarketplace, SyncError, tarballUrl, warningsOf, withContent, type SyncConfig } from "./sync.ts";

/*
  The marketplace sync (`scripts/marketplace/sync.ts`) over a made-up
  repository in a temporary folder: read from a folder (`MARKETPLACE_DIR`) or
  from the pinned ref's tarball (a download the test stands in for, then the
  cache), the site's words added, and every way it refuses to go on.
*/

const CONFIG: SyncConfig = { repo: "acme/plugins", ref: "v1.2.3", docsUrl: "https://acme.example/docs/" };

let work: string;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "marketplace-sync-"));
});
afterEach(() => {
  rmSync(work, { recursive: true, force: true });
});

const write = (file: string, text: string) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const skillMd = (name: string, extra = "") => `---\nname: ${name}\ndescription: ${name} does one thing. Then another.\n${extra}---\n\n# ${name}\n\nThe body.\n`;

/** A repository with two plugins: `alpha` (a README, two skills, `_shared`) and `beta` (no README, one skill). */
const makeRepo = (root: string) => {
  write(
    join(root, ".claude-plugin/marketplace.json"),
    json({
      name: "acme",
      owner: { name: "Acme" },
      description: "Acme's plugins.",
      plugins: [
        { name: "alpha", source: "./plugins/alpha", version: "1.0.0", description: "Alpha, listed.", category: "dev", keywords: ["a", "b"] },
        { name: "beta", source: "./plugins/beta", description: "Beta, listed." },
      ],
    }),
  );
  write(join(root, "plugins/alpha/.claude-plugin/plugin.json"), json({ name: "alpha", version: "1.0.0", description: "Alpha.", license: "MIT", author: { name: "Acme" }, keywords: ["a"] }));
  write(join(root, "plugins/alpha/README.md"), "# alpha\n\nSee [the guide](docs/guide.md).\n");
  write(join(root, "plugins/alpha/skills/one/SKILL.md"), skillMd("one", "disable-model-invocation: true\nargument-hint: <task>\n"));
  write(join(root, "plugins/alpha/skills/two/SKILL.md"), skillMd("two"));
  write(join(root, "plugins/alpha/skills/_shared/scripts/run.sh"), "#!/bin/sh\n");
  write(join(root, "plugins/beta/.claude-plugin/plugin.json"), json({ name: "beta" }));
  write(join(root, "plugins/beta/skills/three/SKILL.md"), skillMd("three"));
  return root;
};

/** The site's checkout: its config and `content/`. */
const makeSite = (root: string) => {
  write(join(root, "marketplace.config.json"), json(CONFIG));
  write(join(root, "content/plugins/alpha.yaml"), "tagline: Alpha, in the site's words.\n");
  write(
    join(root, "content/skills/alpha/one.yaml"),
    [
      "tagline: One, in the site's words.",
      "features:",
      "  - { title: First, text: The first. }",
      "  - { title: Second, text: The second. }",
      "  - { title: Third, text: The third. }",
      "tryPrompt: /alpha:one do it",
      "session: sessions/alpha/one.jsonl",
      "",
    ].join("\n"),
  );
  write(join(root, "content/sessions/alpha/one.jsonl"), '{"type":"user"}\n');
  return root;
};

/** The problems a call fails with. */
const problemsOf = (run: () => unknown): readonly string[] => {
  try {
    run();
  } catch (error) {
    if (error instanceof SyncError) return error.problems;
    throw error;
  }
  throw new Error("it did not fail");
};
const asyncProblemsOf = async (run: () => Promise<unknown>): Promise<readonly string[]> => {
  try {
    await run();
  } catch (error) {
    if (error instanceof SyncError) return error.problems;
    throw error;
  }
  throw new Error("it did not fail");
};

describe("reading a marketplace", () => {
  it("reads the manifest, each plugin's manifest and README, and its skills — never _shared", () => {
    const marketplace = readMarketplace(makeRepo(join(work, "repo")), CONFIG);
    expect(marketplace).toMatchObject({ name: "acme", owner: "Acme", description: "Acme's plugins.", repo: "acme/plugins", ref: "v1.2.3", docsUrl: CONFIG.docsUrl });
    const [alpha, beta] = marketplace.plugins;
    expect(alpha).toMatchObject({
      name: "alpha",
      path: "plugins/alpha",
      listing: { description: "Alpha, listed.", version: "1.0.0", category: "dev", keywords: ["a", "b"] },
      manifest: { version: "1.0.0", description: "Alpha.", license: "MIT", author: "Acme", keywords: ["a"] },
      readme: { path: "plugins/alpha/README.md", text: "# alpha\n\nSee [the guide](docs/guide.md).\n" },
    });
    expect(alpha.skills.map((skill) => skill.name)).toEqual(["one", "two"]);
    expect(alpha.skills[0]).toMatchObject({
      plugin: "alpha",
      path: "plugins/alpha/skills/one/SKILL.md",
      description: "one does one thing. Then another.",
      invocation: "/alpha:one",
      argumentHint: "<task>",
      modelInvocable: false,
    });
    expect(alpha.skills[0].skillMd).toContain("# one");
    expect(alpha.skills[1].modelInvocable).toBe(true);
    // No README, no version: left out, not made up.
    expect(beta.readme).toBeUndefined();
    expect(beta.manifest.version).toBeUndefined();
    expect(beta.listing.version).toBeUndefined();
    expect(beta.skills.map((skill) => skill.invocation)).toEqual(["/beta:three"]);
  });

  it("fails on a manifest that isn't JSON, or isn't there", () => {
    const repo = makeRepo(join(work, "repo"));
    write(join(repo, ".claude-plugin/marketplace.json"), "{ not json");
    expect(problemsOf(() => readMarketplace(repo, CONFIG))[0]).toMatch(/^\.claude-plugin\/marketplace\.json: not valid JSON/);
    rmSync(join(repo, ".claude-plugin/marketplace.json"));
    expect(problemsOf(() => readMarketplace(repo, CONFIG))).toEqual([".claude-plugin/marketplace.json: missing"]);
  });

  it("fails on a malformed manifest, listing every problem at once", () => {
    const repo = makeRepo(join(work, "repo"));
    write(
      join(repo, ".claude-plugin/marketplace.json"),
      json({
        name: "Acme Plugins",
        plugins: [
          { name: "alpha", source: { source: "github", repo: "acme/alpha" } },
          { name: "beta", source: "./plugins/beta", keywords: "b" },
          { name: "gamma", source: "./plugins/gamma" },
          { name: "delta", source: "./../outside" },
          "epsilon",
        ],
      }),
    );
    expect(problemsOf(() => readMarketplace(repo, CONFIG))).toEqual([
      '.claude-plugin/marketplace.json: "name" must be a kebab-case name',
      '.claude-plugin/marketplace.json: "owner" must have a name',
      '.claude-plugin/marketplace.json: plugin "alpha": "source" must be a folder in the repository ("./plugins/alpha"); other sources can\'t be read from it',
      '.claude-plugin/marketplace.json: plugin "beta": "keywords" must be a list of strings',
      '.claude-plugin/marketplace.json: plugin "gamma": its source plugins/gamma/ is missing',
      '.claude-plugin/marketplace.json: plugin "delta": "source" ./../outside is not a folder inside the repository',
      ".claude-plugin/marketplace.json: plugins[4]: not an object",
    ]);
  });

  it("fails on a plugin's manifest that is missing or names another plugin", () => {
    const repo = makeRepo(join(work, "repo"));
    write(join(repo, "plugins/alpha/.claude-plugin/plugin.json"), json({ name: "alfa", version: 1 }));
    rmSync(join(repo, "plugins/beta/.claude-plugin/plugin.json"));
    expect(problemsOf(() => readMarketplace(repo, CONFIG))).toEqual([
      'plugins/alpha/.claude-plugin/plugin.json: "name" is "alfa", not the marketplace\'s "alpha"',
      'plugins/alpha/.claude-plugin/plugin.json: "version" must be a string',
      "plugins/beta/.claude-plugin/plugin.json: missing",
    ]);
  });

  it("fails on a skill with no frontmatter name, frontmatter that isn't YAML, a name not its folder's, or no SKILL.md", () => {
    const repo = makeRepo(join(work, "repo"));
    write(join(repo, "plugins/alpha/skills/one/SKILL.md"), "# one\n\nNo frontmatter at all.\n");
    write(join(repo, "plugins/alpha/skills/two/SKILL.md"), "---\ndescription: a name is missing\n---\n");
    write(join(repo, "plugins/beta/skills/three/SKILL.md"), "---\nname: [unclosed\n---\n");
    write(join(repo, "plugins/beta/skills/four/SKILL.md"), skillMd("fore"));
    mkdirSync(join(repo, "plugins/beta/skills/five"));
    expect(problemsOf(() => readMarketplace(repo, CONFIG))).toEqual([
      "plugins/alpha/skills/one/SKILL.md: no frontmatter name",
      "plugins/alpha/skills/two/SKILL.md: no frontmatter name",
      "plugins/beta/skills/five/SKILL.md: missing (every folder under skills/ but _shared is a skill)",
      'plugins/beta/skills/four/SKILL.md: its frontmatter name "fore" is not its folder\'s "four"',
      expect.stringMatching(/^plugins\/beta\/skills\/three\/SKILL\.md: its frontmatter is not valid YAML/),
    ]);
  });

  it("parses a frontmatter block, and has none for a file that doesn't open with one", () => {
    expect(frontmatterOf("---\nname: x\n---\nbody")).toEqual({ data: { name: "x" } });
    expect(frontmatterOf("# x\n---\nname: x\n---\n")).toBeUndefined();
  });
});

describe("the site's words (content/)", () => {
  const read = () => readMarketplace(makeRepo(join(work, "repo")), CONFIG);

  it("adds a plugin's tagline and a skill's words and session; what has none renders from the repository", () => {
    const site = makeSite(join(work, "site"));
    const [alpha, beta] = withContent(read(), join(site, "content")).plugins;
    expect(alpha.tagline).toBe("Alpha, in the site's words.");
    expect(alpha.skills[0].words).toEqual({
      tagline: "One, in the site's words.",
      features: [
        { title: "First", text: "The first." },
        { title: "Second", text: "The second." },
        { title: "Third", text: "The third." },
      ],
      tryPrompt: "/alpha:one do it",
    });
    expect(alpha.skills[0].session).toBe("sessions/alpha/one.jsonl");
    expect(alpha.skills[1].words).toBeUndefined();
    expect(alpha.skills[1].session).toBeUndefined();
    expect(beta.tagline).toBeUndefined();
  });

  it("is optional: no content/ folder, no words", () => {
    expect(withContent(read(), join(work, "no-content")).plugins[0].tagline).toBeUndefined();
  });

  it("fails on words for a plugin or a skill the marketplace doesn't have", () => {
    const site = makeSite(join(work, "site"));
    write(join(site, "content/plugins/omega.yaml"), "tagline: Not there.\n");
    write(join(site, "content/skills/alpha/zero.yaml"), "tagline: Not there.\n");
    write(join(site, "content/skills/omega/one.yaml"), "tagline: Not there.\n");
    expect(problemsOf(() => withContent(read(), join(site, "content")))).toEqual([
      'content/plugins/omega.yaml: the marketplace has no plugin "omega"',
      'content/skills/alpha/zero.yaml: plugin "alpha" has no skill "zero"',
      'content/skills/omega: the marketplace has no plugin "omega"',
    ]);
  });

  it("fails on words of the wrong shape, an unknown key, a missing session or a file that isn't .yaml", () => {
    const site = makeSite(join(work, "site"));
    write(join(site, "content/plugins/alpha.yaml"), "tagline: ''\nslogan: extra\n");
    write(join(site, "content/plugins/beta.yml"), "tagline: Beta.\n");
    write(join(site, "content/skills/alpha/one.yaml"), "tagline: One.\nfeatures:\n  - { title: Only one, text: x }\ntryPrompt: go\nsession: sessions/alpha/missing.jsonl\n");
    write(join(site, "content/skills/alpha/two.yaml"), "tagline: Two.\nfeatures: [{ title: a, text: a }, { title: b }, c]\ntryPrompt: go\nsession: ../secrets.jsonl\n");
    expect(problemsOf(() => withContent(read(), join(site, "content")))).toEqual([
      "content/plugins/beta.yml: not a .yaml file",
      'content/plugins/alpha.yaml: unknown key "slogan" (allowed: tagline)',
      'content/plugins/alpha.yaml: "tagline" must be a non-empty string',
      'content/skills/alpha/one.yaml: "features" must be a list of three',
      "content/skills/alpha/one.yaml: its session content/sessions/alpha/missing.jsonl is missing",
      'content/skills/alpha/two.yaml: features[1]: "text" must be a non-empty string',
      "content/skills/alpha/two.yaml: features[2]: must have a title and a text",
      'content/skills/alpha/two.yaml: "session" must be a .jsonl path under content/sessions/ (sessions/<plugin>/<skill>.jsonl)',
    ]);
  });
});

describe("the source", () => {
  it("is MARKETPLACE_DIR as it is, when set — and fails when there's no marketplace there", async () => {
    const repo = makeRepo(join(work, "repo"));
    const download = () => Promise.reject(new Error("no download expected"));
    expect(await resolveSource({ config: CONFIG, marketplaceDir: repo, cacheDir: join(work, "cache"), download })).toEqual({ dir: repo, from: "dir" });
    expect(await asyncProblemsOf(() => resolveSource({ config: CONFIG, marketplaceDir: work, cacheDir: join(work, "cache"), download }))).toEqual([
      `MARKETPLACE_DIR=${work}: no .claude-plugin/marketplace.json there`,
    ]);
  });

  /** The repository as GitHub's tarball of a tag has it: one top folder (`plugins-1.2.3/`). */
  const tarball = (): Uint8Array => {
    const parent = join(work, "tar-src");
    makeRepo(join(parent, "plugins-1.2.3"));
    const file = join(work, "release.tar.gz");
    execFileSync("tar", ["-czf", file, "-C", parent, "plugins-1.2.3"]);
    return readFileSync(file);
  };

  it("is the pinned ref's tarball otherwise: downloaded once from codeload, unpacked into the cache, then reused", async () => {
    const bytes = tarball();
    const asked: string[] = [];
    const download = async (url: string) => {
      asked.push(url);
      return bytes;
    };
    const cacheDir = join(work, "cache");
    const first = await resolveSource({ config: CONFIG, cacheDir, download });
    expect(first).toEqual({ dir: join(cacheDir, "acme-plugins-v1.2.3"), from: "download" });
    expect(asked).toEqual(["https://codeload.github.com/acme/plugins/tar.gz/refs/tags/v1.2.3"]);
    expect(readMarketplace(first.dir, CONFIG).plugins.map((plugin) => plugin.name)).toEqual(["alpha", "beta"]);
    const second = await resolveSource({ config: CONFIG, cacheDir, download });
    expect(second).toEqual({ dir: first.dir, from: "cache" });
    expect(asked).toHaveLength(1);
    expect(tarballUrl(CONFIG)).toBe(asked[0]);
  });

  it("fails on a download that fails, isn't a tarball, or holds no marketplace — and caches nothing", async () => {
    const cacheDir = join(work, "cache");
    const refused = () => Promise.reject(new SyncError(["https://codeload.github.com/acme/plugins/tar.gz/refs/tags/v1.2.3: HTTP 404"]));
    expect(await asyncProblemsOf(() => resolveSource({ config: CONFIG, cacheDir, download: refused }))).toEqual([
      "https://codeload.github.com/acme/plugins/tar.gz/refs/tags/v1.2.3: HTTP 404",
    ]);
    const garbage = async () => new TextEncoder().encode("<html>not a tarball</html>");
    expect((await asyncProblemsOf(() => resolveSource({ config: CONFIG, cacheDir, download: garbage })))[0]).toMatch(/not a tarball tar can unpack/);
    const parent = join(work, "empty-src");
    write(join(parent, "plugins-1.2.3/README.md"), "no marketplace here\n");
    execFileSync("tar", ["-czf", join(work, "empty.tar.gz"), "-C", parent, "plugins-1.2.3"]);
    const empty = async () => readFileSync(join(work, "empty.tar.gz"));
    expect(await asyncProblemsOf(() => resolveSource({ config: CONFIG, cacheDir, download: empty }))).toEqual([
      "https://codeload.github.com/acme/plugins/tar.gz/refs/tags/v1.2.3: the archive has no .claude-plugin/marketplace.json",
    ]);
    expect(existsSync(join(cacheDir, "acme-plugins-v1.2.3"))).toBe(false);
  });
});

describe("the config", () => {
  it("is the repository, a release tag and the docs' address — checked", () => {
    const file = join(work, "marketplace.config.json");
    write(file, json(CONFIG));
    expect(readConfig(file)).toEqual(CONFIG);
    write(file, json({ repo: "acme", ref: "v1 2", docsUrl: "http://acme.example" }));
    expect(problemsOf(() => readConfig(file))).toEqual([
      `${file}: "repo" must be owner/name`,
      `${file}: "ref" must be a release tag (letters, digits, . _ -)`,
      `${file}: "docsUrl" must be an https URL`,
    ]);
  });
});

describe("the whole sync", () => {
  it("writes the typed module from either source, and rewrites it only when it changed", async () => {
    const site = makeSite(join(work, "site"));
    const repo = makeRepo(join(work, "repo"));
    const out = join(site, "src/generated/marketplace.ts");
    const first = await syncMarketplace({ root: site, marketplaceDir: repo });
    expect(first).toMatchObject({ out, written: true, warnings: [], source: { from: "dir" } });
    const text = readFileSync(out, "utf8");
    expect(text).toContain('import type { Marketplace } from "../data/types";');
    expect(text).toContain("export const MARKETPLACE: Marketplace = {");
    expect(text).toBe(renderModule(first.marketplace));
    expect((await syncMarketplace({ root: site, marketplaceDir: repo })).written).toBe(false);

    const parent = join(work, "tar-src");
    makeRepo(join(parent, "plugins-1.2.3"));
    execFileSync("tar", ["-czf", join(work, "release.tar.gz"), "-C", parent, "plugins-1.2.3"]);
    const fromTarball = await syncMarketplace({ root: site, download: async () => readFileSync(join(work, "release.tar.gz")) });
    expect(fromTarball).toMatchObject({ written: false, source: { from: "download", dir: join(site, ".cache/marketplace/acme-plugins-v1.2.3") } });
  });

  it("shows each plugin's versions as written, and says when its two manifests differ", () => {
    const repo = makeRepo(join(work, "repo"));
    write(join(repo, "plugins/alpha/.claude-plugin/plugin.json"), json({ name: "alpha", version: "1.1.0" }));
    const marketplace = readMarketplace(repo, CONFIG);
    expect(marketplace.plugins[0].listing.version).toBe("1.0.0");
    expect(marketplace.plugins[0].manifest.version).toBe("1.1.0");
    expect(warningsOf(marketplace)).toEqual(['plugin "alpha": the marketplace lists version 1.0.0, its plugin.json says 1.1.0']);
  });
});
