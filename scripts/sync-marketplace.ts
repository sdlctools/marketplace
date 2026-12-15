#!/usr/bin/env node
/*
  **`yarn sync`** — reads the marketplace the site shows and writes
  `src/generated/marketplace.ts` (`scripts/marketplace/sync.ts` is the logic).
  Runs before `yarn dev`, `yarn build` and the tests (their `pre*` scripts).

    yarn sync                                         the pinned ref's tarball (marketplace.config.json), cached in .cache/
    MARKETPLACE_DIR=../plugins-checkout yarn sync     a local checkout, as it is (for development)

  Exits 1 with every problem listed when the marketplace or content/ is wrong.
*/
import { relative } from "node:path";
import { fileURLToPath } from "node:url";

import { SyncError, syncMarketplace } from "./marketplace/sync.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const FROM = { dir: "MARKETPLACE_DIR", cache: "the cached tarball", download: "the tarball, downloaded now" } as const;

try {
  const { marketplace, source, out, written, warnings } = await syncMarketplace({ root, marketplaceDir: process.env.MARKETPLACE_DIR });
  const skills = marketplace.plugins.reduce((count, plugin) => count + plugin.skills.length, 0);
  const sessions = marketplace.plugins.reduce((count, plugin) => count + plugin.skills.filter((skill) => skill.session !== undefined).length, 0);
  console.log(
    `sync: ${marketplace.repo}@${marketplace.ref} from ${FROM[source.from]}${source.from === "dir" ? ` (${source.dir}, as it is)` : ""}: ` +
      `${marketplace.plugins.length} plugins, ${skills} skills, ${sessions} sessions → ${relative(root, out)}${written ? "" : " (unchanged)"}`,
  );
  for (const warning of warnings) console.warn(`sync: warning: ${warning}`);
} catch (error) {
  console.error(error instanceof SyncError ? error.message : `marketplace sync failed: ${(error as Error).stack ?? String(error)}`);
  process.exit(1);
}
