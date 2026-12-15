/*
  **The marketplace, read at build time** — the logic of `yarn sync`
  (`scripts/sync-marketplace.ts`): the pinned repository (`marketplace.config.json`)
  from a local folder (`MARKETPLACE_DIR`) or its release tarball, plus the
  site's own words (`content/`), checked and written as one module the app
  imports (`src/generated/marketplace.ts`, gitignored).

  It fails loudly, listing every problem at once: a malformed manifest, a
  plugin whose source it can't read, a skill with no frontmatter name, words
  in `content/` for a plugin or a skill the marketplace doesn't have.

  Plain Node (24 runs this TypeScript as is): no dependency but `yaml`, and
  `tar` to unpack the download.
*/
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";

import type { Marketplace, MarketplacePlugin, MarketplaceSkill, SkillFeature, SkillWords } from "../../src/data/types.ts";

/** Everything wrong, one line each: the sync stops on it and prints them all. */
export class SyncError extends Error {
  readonly problems: readonly string[];
  constructor(problems: readonly string[]) {
    super(`marketplace sync failed:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
    this.name = "SyncError";
    this.problems = problems;
  }
}

/** `marketplace.config.json`: which repository, at which ref, and where its docs are. */
export type SyncConfig = { repo: string; ref: string; docsUrl: string };

export const MANIFEST = ".claude-plugin/marketplace.json";
const PLUGIN_MANIFEST = ".claude-plugin/plugin.json";

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const readConfig = (file: string): SyncConfig => {
  let config: unknown;
  try {
    config = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new SyncError([`${file}: ${(error as Error).message}`]);
  }
  const problems: string[] = [];
  if (!isObject(config)) throw new SyncError([`${file}: not a JSON object`]);
  if (typeof config.repo !== "string" || !/^[\w.-]+\/[\w.-]+$/.test(config.repo)) problems.push(`${file}: "repo" must be owner/name`);
  if (typeof config.ref !== "string" || !/^[\w.-]+$/.test(config.ref)) problems.push(`${file}: "ref" must be a release tag (letters, digits, . _ -)`);
  if (typeof config.docsUrl !== "string" || !/^https:\/\//.test(config.docsUrl)) problems.push(`${file}: "docsUrl" must be an https URL`);
  if (problems.length > 0) throw new SyncError(problems);
  return { repo: config.repo as string, ref: config.ref as string, docsUrl: config.docsUrl as string };
};

/* --- the source: a folder, or the pinned ref's tarball ------------------- */

/** The release's tarball: GitHub's, no credentials needed for a public repository. */
export const tarballUrl = (config: SyncConfig): string => `https://codeload.github.com/${config.repo}/tar.gz/refs/tags/${config.ref}`;

/** Fetches a URL's bytes. The sync's own is `fetch`; a test passes one of its own. */
export type Download = (url: string) => Promise<Uint8Array>;

export const httpDownload: Download = async (url) => {
  let response: Response;
  try {
    response = await fetch(url, { redirect: "follow" });
  } catch (error) {
    throw new SyncError([`${url}: ${(error as Error).message}`]);
  }
  if (!response.ok) throw new SyncError([`${url}: HTTP ${response.status}`]);
  return new Uint8Array(await response.arrayBuffer());
};

export type Source = {
  /** The repository's root. */
  dir: string;
  /** `dir`: `MARKETPLACE_DIR`, as it is; `cache`: the tarball unpacked before; `download`: fetched now. */
  from: "dir" | "cache" | "download";
};

/**
 * **Where the marketplace is read from.** `marketplaceDir` (`MARKETPLACE_DIR`)
 * when given: a checkout, read as it is. Otherwise the pinned ref's tarball,
 * unpacked once into `cacheDir/<owner>-<repo>-<ref>/` (marked complete only
 * once whole) and reused after.
 */
export const resolveSource = async ({
  config,
  marketplaceDir,
  cacheDir,
  download = httpDownload,
}: {
  config: SyncConfig;
  marketplaceDir?: string;
  cacheDir: string;
  download?: Download;
}): Promise<Source> => {
  if (marketplaceDir !== undefined && marketplaceDir !== "") {
    const dir = resolve(marketplaceDir);
    if (!existsSync(join(dir, MANIFEST))) throw new SyncError([`MARKETPLACE_DIR=${marketplaceDir}: no ${MANIFEST} there`]);
    return { dir, from: "dir" };
  }
  const target = join(cacheDir, `${config.repo.replace("/", "-")}-${config.ref}`);
  if (existsSync(join(target, ".complete"))) return { dir: target, from: "cache" };

  const url = tarballUrl(config);
  mkdirSync(cacheDir, { recursive: true });
  // The download and its unpacking in a new, empty folder of their own; moved into place only once whole.
  const work = mkdtempSync(join(cacheDir, ".download-"));
  try {
    const archive = join(work, "source.tar.gz");
    writeFileSync(archive, await download(url));
    const tree = join(work, "tree");
    mkdirSync(tree);
    try {
      execFileSync("tar", ["-xzf", archive, "-C", tree, "--strip-components=1"], { stdio: ["ignore", "ignore", "pipe"] });
    } catch (error) {
      throw new SyncError([`${url}: not a tarball tar can unpack (${String((error as { stderr?: Buffer }).stderr ?? error).trim()})`]);
    }
    if (!existsSync(join(tree, MANIFEST))) throw new SyncError([`${url}: the archive has no ${MANIFEST}`]);
    writeFileSync(join(tree, ".complete"), `${url}\n`);
    rmSync(target, { recursive: true, force: true });
    renameSync(tree, target);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  return { dir: target, from: "download" };
};

/* --- reading the repository ----------------------------------------------- */

const readJson = (file: string, shown: string, problems: string[]): Json | undefined => {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    problems.push(`${shown}: ${existsSync(file) ? `not valid JSON (${(error as Error).message})` : "missing"}`);
    return undefined;
  }
  if (!isObject(value)) {
    problems.push(`${shown}: not a JSON object`);
    return undefined;
  }
  return value;
};

/** An optional string field: the value, `undefined` when absent; a wrong type is a problem. */
const optionalString = (object: Json, key: string, where: string, problems: string[]): string | undefined => {
  const value = object[key];
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    problems.push(`${where}: "${key}" must be a string`);
    return undefined;
  }
  return value;
};

const stringList = (object: Json, key: string, where: string, problems: string[]): string[] => {
  const value = object[key];
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    problems.push(`${where}: "${key}" must be a list of strings`);
    return [];
  }
  return value;
};

/** A manifest's author: a name, or `{ name }`. */
const authorOf = (value: unknown): string | undefined =>
  typeof value === "string" ? value : isObject(value) && typeof value.name === "string" ? value.name : undefined;

/** A `SKILL.md`'s frontmatter, parsed — `undefined` when it has none (no `---` block first). */
export const frontmatterOf = (text: string): { data: unknown } | undefined => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (match === null) return undefined;
  return { data: parseYaml(match[1]) };
};

const readSkill = (dir: string, plugin: string, pluginPath: string, folder: string, problems: string[]): MarketplaceSkill | undefined => {
  const path = `${pluginPath}/skills/${folder}/SKILL.md`;
  const file = join(dir, path);
  if (!existsSync(file)) {
    problems.push(`${path}: missing (every folder under skills/ but _shared is a skill)`);
    return undefined;
  }
  const skillMd = readFileSync(file, "utf8");
  let frontmatter: { data: unknown } | undefined;
  try {
    frontmatter = frontmatterOf(skillMd);
  } catch (error) {
    problems.push(`${path}: its frontmatter is not valid YAML (${(error as Error).message.split("\n")[0]})`);
    return undefined;
  }
  const data = frontmatter?.data;
  if (!isObject(data) || typeof data.name !== "string" || data.name.trim() === "") {
    problems.push(`${path}: no frontmatter name`);
    return undefined;
  }
  if (data.name !== folder) {
    problems.push(`${path}: its frontmatter name "${data.name}" is not its folder's "${folder}"`);
    return undefined;
  }
  const description = optionalString(data, "description", path, problems) ?? "";
  const argumentHint = optionalString(data, "argument-hint", path, problems);
  const disabled = data["disable-model-invocation"];
  if (disabled !== undefined && typeof disabled !== "boolean") problems.push(`${path}: "disable-model-invocation" must be true or false`);
  return {
    name: data.name,
    plugin,
    path,
    description: description.trim(),
    invocation: `/${plugin}:${data.name}`,
    ...(argumentHint !== undefined && { argumentHint }),
    modelInvocable: disabled !== true,
    skillMd,
  };
};

/** The skills of a plugin: every folder under its `skills/` but `_shared` (and any `_`- or `.`-named one), by name. */
const readSkills = (dir: string, plugin: string, pluginPath: string, problems: string[]): MarketplaceSkill[] => {
  const skillsDir = join(dir, pluginPath, "skills");
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_") && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort()
    .flatMap((folder) => readSkill(dir, plugin, pluginPath, folder, problems) ?? []);
};

const readPlugin = (dir: string, entry: unknown, index: number, problems: string[]): MarketplacePlugin | undefined => {
  const where = `${MANIFEST}: plugins[${index}]`;
  if (!isObject(entry)) {
    problems.push(`${where}: not an object`);
    return undefined;
  }
  const name = entry.name;
  if (typeof name !== "string" || !NAME.test(name)) {
    problems.push(`${where}: "name" must be a kebab-case name`);
    return undefined;
  }
  const here = `${MANIFEST}: plugin "${name}"`;
  const source = entry.source;
  if (typeof source !== "string" || !source.startsWith("./")) {
    problems.push(`${here}: "source" must be a folder in the repository ("./plugins/${name}"); other sources can't be read from it`);
    return undefined;
  }
  const path = source.slice(2).replace(/\/+$/, "");
  if (path === "" || path.split("/").some((part) => part === ".." || part === "." || part === "")) {
    problems.push(`${here}: "source" ${source} is not a folder inside the repository`);
    return undefined;
  }
  if (!existsSync(join(dir, path)) || !statSync(join(dir, path)).isDirectory()) {
    problems.push(`${here}: its source ${path}/ is missing`);
    return undefined;
  }
  const listing = {
    description: optionalString(entry, "description", here, problems) ?? "",
    ...(typeof entry.version === "string" ? { version: entry.version } : {}),
    ...(typeof entry.category === "string" ? { category: entry.category } : {}),
    keywords: stringList(entry, "keywords", here, problems),
  };
  if (entry.version !== undefined && typeof entry.version !== "string") problems.push(`${here}: "version" must be a string`);
  if (entry.category !== undefined && typeof entry.category !== "string") problems.push(`${here}: "category" must be a string`);

  const manifestPath = `${path}/${PLUGIN_MANIFEST}`;
  const json = readJson(join(dir, manifestPath), manifestPath, problems);
  if (json === undefined) return undefined;
  if (json.name !== name) problems.push(`${manifestPath}: "name" is ${JSON.stringify(json.name)}, not the marketplace's "${name}"`);
  const version = optionalString(json, "version", manifestPath, problems);
  const description = optionalString(json, "description", manifestPath, problems);
  const license = optionalString(json, "license", manifestPath, problems);
  const homepage = optionalString(json, "homepage", manifestPath, problems);
  const author = authorOf(json.author);
  const manifest = {
    ...(version !== undefined && { version }),
    ...(description !== undefined && { description }),
    ...(license !== undefined && { license }),
    ...(author !== undefined && { author }),
    ...(homepage !== undefined && { homepage }),
    keywords: stringList(json, "keywords", manifestPath, problems),
  };

  const readmePath = `${path}/README.md`;
  const readme = existsSync(join(dir, readmePath)) ? { path: readmePath, text: readFileSync(join(dir, readmePath), "utf8") } : undefined;
  return { name, path, listing, manifest, ...(readme !== undefined && { readme }), skills: readSkills(dir, name, path, problems) };
};

/** **The marketplace as the repository has it**, checked: its manifest, each plugin's, their READMEs and skills. */
export const readMarketplace = (dir: string, config: SyncConfig): Marketplace => {
  const problems: string[] = [];
  const json = readJson(join(dir, MANIFEST), MANIFEST, problems);
  if (json === undefined) throw new SyncError(problems);
  if (typeof json.name !== "string" || !NAME.test(json.name)) problems.push(`${MANIFEST}: "name" must be a kebab-case name`);
  const owner = authorOf(json.owner);
  if (owner === undefined) problems.push(`${MANIFEST}: "owner" must have a name`);
  const metadata = isObject(json.metadata) ? json.metadata : {};
  const description = optionalString(json, "description", MANIFEST, problems) ?? optionalString(metadata, "description", `${MANIFEST}: metadata`, problems) ?? "";
  if (!Array.isArray(json.plugins) || json.plugins.length === 0) problems.push(`${MANIFEST}: "plugins" must be a list of at least one plugin`);
  const plugins = (Array.isArray(json.plugins) ? json.plugins : []).flatMap((entry, index) => readPlugin(dir, entry, index, problems) ?? []);
  const names = plugins.map((plugin) => plugin.name);
  for (const name of new Set(names)) if (names.filter((other) => other === name).length > 1) problems.push(`${MANIFEST}: plugin "${name}" is listed twice`);
  if (problems.length > 0) throw new SyncError(problems);
  return { name: json.name as string, description, owner: owner as string, repo: config.repo, ref: config.ref, docsUrl: config.docsUrl, plugins };
};

/* --- the site's own words ---------------------------------------------- */

const yamlFile = (file: string, shown: string, problems: string[]): Json | undefined => {
  let value: unknown;
  try {
    value = parseYaml(readFileSync(file, "utf8"));
  } catch (error) {
    problems.push(`${shown}: not valid YAML (${(error as Error).message.split("\n")[0]})`);
    return undefined;
  }
  if (!isObject(value)) {
    problems.push(`${shown}: not a mapping`);
    return undefined;
  }
  return value;
};

const unknownKeys = (object: Json, allowed: readonly string[], shown: string, problems: string[]) => {
  for (const key of Object.keys(object)) if (!allowed.includes(key)) problems.push(`${shown}: unknown key "${key}" (allowed: ${allowed.join(", ")})`);
};

const requiredText = (object: Json, key: string, shown: string, problems: string[]): string => {
  const value = object[key];
  if (typeof value !== "string" || value.trim() === "") {
    problems.push(`${shown}: "${key}" must be a non-empty string`);
    return "";
  }
  return value.trim();
};

/** The `.yaml` files of a folder, by name without the extension; anything else in it is a problem. */
const yamlFilesOf = (dir: string, shown: string, problems: string[]): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap((entry) => {
        if (entry.isFile() && entry.name.endsWith(".yaml")) return [entry.name.slice(0, -".yaml".length)];
        problems.push(`${shown}/${entry.name}: not a .yaml file`);
        return [];
      })
    : [];

const readSkillWords = (
  contentDir: string,
  plugin: string,
  skill: string,
  problems: string[],
): { words: SkillWords; session?: string } | undefined => {
  const shown = `content/skills/${plugin}/${skill}.yaml`;
  const data = yamlFile(join(contentDir, "skills", plugin, `${skill}.yaml`), shown, problems);
  if (data === undefined) return undefined;
  unknownKeys(data, ["tagline", "features", "tryPrompt", "session"], shown, problems);
  const features: SkillFeature[] = [];
  if (!Array.isArray(data.features) || data.features.length !== 3) problems.push(`${shown}: "features" must be a list of three`);
  else
    data.features.forEach((feature: unknown, index: number) => {
      const where = `${shown}: features[${index}]`;
      if (!isObject(feature)) {
        problems.push(`${where}: must have a title and a text`);
        return;
      }
      unknownKeys(feature, ["title", "text"], where, problems);
      features.push({ title: requiredText(feature, "title", where, problems), text: requiredText(feature, "text", where, problems) });
    });
  const words = { tagline: requiredText(data, "tagline", shown, problems), features, tryPrompt: requiredText(data, "tryPrompt", shown, problems) };
  if (data.session === undefined) return { words };
  const session = data.session;
  if (typeof session !== "string" || !/^sessions\/[\w.-]+(?:\/[\w.-]+)*\.jsonl$/.test(session) || session.includes("..")) {
    problems.push(`${shown}: "session" must be a .jsonl path under content/sessions/ (sessions/<plugin>/<skill>.jsonl)`);
    return { words };
  }
  if (!existsSync(join(contentDir, session))) problems.push(`${shown}: its session content/${session} is missing`);
  return { words, session };
};

/**
 * **The marketplace with the site's words** — `content/plugins/<plugin>.yaml`
 * (a tagline) and `content/skills/<plugin>/<skill>.yaml` (a tagline, three
 * features, a prompt to try, its session), each checked; a file for a plugin
 * or a skill the marketplace doesn't have is a problem. What has no file
 * renders from the repository alone.
 */
export const withContent = (marketplace: Marketplace, contentDir: string): Marketplace => {
  const problems: string[] = [];
  const byName = new Map(marketplace.plugins.map((plugin) => [plugin.name, plugin]));

  const taglines = new Map<string, string>();
  for (const name of yamlFilesOf(join(contentDir, "plugins"), "content/plugins", problems)) {
    const shown = `content/plugins/${name}.yaml`;
    if (!byName.has(name)) {
      problems.push(`${shown}: the marketplace has no plugin "${name}"`);
      continue;
    }
    const data = yamlFile(join(contentDir, "plugins", `${name}.yaml`), shown, problems);
    if (data === undefined) continue;
    unknownKeys(data, ["tagline"], shown, problems);
    taglines.set(name, requiredText(data, "tagline", shown, problems));
  }

  const skillWords = new Map<string, { words: SkillWords; session?: string }>();
  const skillsDir = join(contentDir, "skills");
  if (existsSync(skillsDir)) {
    for (const entry of readdirSync(skillsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const plugin = byName.get(entry.name);
      if (!entry.isDirectory() || plugin === undefined) {
        problems.push(`content/skills/${entry.name}: the marketplace has no plugin "${entry.name}"`);
        continue;
      }
      for (const skill of yamlFilesOf(join(skillsDir, entry.name), `content/skills/${entry.name}`, problems)) {
        if (!plugin.skills.some((candidate) => candidate.name === skill)) {
          problems.push(`content/skills/${entry.name}/${skill}.yaml: plugin "${entry.name}" has no skill "${skill}"`);
          continue;
        }
        const read = readSkillWords(contentDir, entry.name, skill, problems);
        if (read !== undefined) skillWords.set(`${entry.name}/${skill}`, read);
      }
    }
  }
  if (problems.length > 0) throw new SyncError(problems);

  return {
    ...marketplace,
    plugins: marketplace.plugins.map((plugin) => ({
      ...plugin,
      ...(taglines.has(plugin.name) && { tagline: taglines.get(plugin.name) }),
      skills: plugin.skills.map((skill) => {
        const read = skillWords.get(`${plugin.name}/${skill.name}`);
        return read === undefined ? skill : { ...skill, words: read.words, ...(read.session !== undefined && { session: read.session }) };
      }),
    })),
  };
};

/* --- writing it ------------------------------------------------------------ */

/** The generated module: the data as a typed constant, so `tsc` holds it to `Marketplace`. */
export const renderModule = (marketplace: Marketplace): string =>
  [
    `// Generated by scripts/sync-marketplace.ts from ${marketplace.repo}@${marketplace.ref} and content/. Do not edit: run \`yarn sync\`.`,
    'import type { Marketplace } from "../data/types";',
    "",
    `export const MARKETPLACE: Marketplace = ${JSON.stringify(marketplace, null, 2)};`,
    "",
  ].join("\n");

/** Differences worth a line, not a failure: a plugin whose two manifests give different versions. */
export const warningsOf = (marketplace: Marketplace): string[] =>
  marketplace.plugins.flatMap((plugin) =>
    plugin.listing.version !== undefined && plugin.manifest.version !== undefined && plugin.listing.version !== plugin.manifest.version
      ? [`plugin "${plugin.name}": the marketplace lists version ${plugin.listing.version}, its plugin.json says ${plugin.manifest.version}`]
      : [],
  );

export type SyncResult = { marketplace: Marketplace; source: Source; out: string; written: boolean; warnings: string[] };

/**
 * **The whole sync**: the config, the source, the repository read and
 * checked, the site's words added, the module written (only when it
 * changed, so a running dev server isn't reloaded for nothing).
 */
export const syncMarketplace = async ({
  root,
  marketplaceDir,
  download,
  out = join(root, "src/generated/marketplace.ts"),
}: {
  root: string;
  marketplaceDir?: string;
  download?: Download;
  out?: string;
}): Promise<SyncResult> => {
  const config = readConfig(join(root, "marketplace.config.json"));
  const source = await resolveSource({ config, marketplaceDir, cacheDir: join(root, ".cache/marketplace"), download });
  const marketplace = withContent(readMarketplace(source.dir, config), join(root, "content"));
  const text = renderModule(marketplace);
  const written = !existsSync(out) || readFileSync(out, "utf8") !== text;
  if (written) {
    mkdirSync(resolve(out, ".."), { recursive: true });
    writeFileSync(out, text);
  }
  return { marketplace, source, out, written, warnings: warningsOf(marketplace) };
};
