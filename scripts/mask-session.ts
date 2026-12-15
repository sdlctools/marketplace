#!/usr/bin/env node
/*
  **A recorded session, masked for the site** — `yarn sessions:mask <log.jsonl> <plugin>/<skill>`
  writes `content/sessions/<plugin>/<skill>.jsonl` from a Claude Code session log, never changing the original.

  Through @conversationjs/redact (its README is the reference):
    - its secret rules (provider keys, tokens after Bearer, secret-sounding assignments and flags, private keys),
      plus Atlassian API tokens (ATATT…/ATCTT…), Jira account and cloud ids and Gravatar hashes, which it doesn't
      know;
    - email addresses (`emails`), home folders shown as `~` (`home`);
    - only what the player reads (`viewableOnly`: no API requests, attachments, account ids), no thinking;
    - the private values in `session-masks.local.yaml` (gitignored: the values are the secret), each a pattern and
      what it becomes — the user's names and handle, the Jira site. The file is required, so a copy is never made
      without them. Its shape: `session-masks.example.yaml`.

  Prints what was masked and taken out, and the sizes. Masking is best effort: read the copy, then record what you
  checked in docs/sessions-review.md.
*/
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { redactLog, SECRET_RULES } from "@conversationjs/redact";
import { parse as parseYaml } from "yaml";

const root = fileURLToPath(new URL("..", import.meta.url));
const fail = (message: string): never => {
  console.error(`sessions:mask: ${message}`);
  process.exit(1);
};

const [input, target] = process.argv.slice(2);
if (input === undefined || target === undefined || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(target)) {
  fail("usage: yarn sessions:mask <session.jsonl> <plugin>/<skill>");
}

type Rule = (typeof SECRET_RULES)[number];

/** Atlassian API tokens: a fixed prefix the built-in rules don't list. */
const ATLASSIAN_TOKEN: Rule = { id: "atlassian-token", description: "Atlassian API token", pattern: /\bATA?C?TT[A-Za-z0-9_\-=]{20,}/g };
/** A Jira account id (`712020:<uuid>`, also URL-encoded): it names a person. */
const JIRA_ACCOUNT_ID: Rule = {
  id: "jira-account-id",
  description: "Jira account id",
  pattern: /\b\d{6}(?::|%3A)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
};
/** A Jira site's cloud id, in the API's addresses (`api.atlassian.com/ex/jira/<id>/…`): it names the site. */
const JIRA_CLOUD_ID: Rule = { id: "jira-cloud-id", description: "Jira cloud id", pattern: /(?<=\/ex\/jira\/)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi };
/** A Gravatar picture's hash (Jira's avatars): an email address's, so it names a person. */
const GRAVATAR_HASH: Rule = { id: "gravatar-hash", description: "Gravatar hash", pattern: /(?<=gravatar\.com\/avatar\/)[0-9a-f]{32}/gi };

const masksFile = join(root, "session-masks.local.yaml");
let entries: unknown;
try {
  entries = parseYaml(readFileSync(masksFile, "utf8"));
} catch (error) {
  fail(`${relative(root, masksFile)}: ${(error as Error).message} — copy session-masks.example.yaml and fill in the private values`);
}
if (!Array.isArray(entries) || entries.length === 0) fail(`${relative(root, masksFile)}: a list of { find, replace }`);
const localRules: Rule[] = (entries as unknown[]).map((entry, index) => {
  const { find, replace } = (entry ?? {}) as { find?: unknown; replace?: unknown };
  if (typeof find !== "string" || find === "" || typeof replace !== "string") fail(`${relative(root, masksFile)}: entry ${index + 1} needs a find (a pattern) and a replace`);
  return { id: `local-${index + 1}`, description: "a private value", pattern: new RegExp(find as string, "gi"), replace: () => replace as string };
});

const text = readFileSync(input as string, "utf8");
const { log, summary, removed } = redactLog(text, {
  // The private values first: what they leave (a name in an address) is still there for the rules after.
  rules: [...localRules, ...SECRET_RULES, ATLASSIAN_TOKEN, JIRA_ACCOUNT_ID, JIRA_CLOUD_ID, GRAVATAR_HASH],
  emails: true,
  home: true,
  // The co-author line Claude writes in a commit: an address, but no one's private one.
  keep: ["noreply@anthropic.com"],
  viewableOnly: true,
  drop: ["thinking"],
});

const out = join(root, "content/sessions", `${target}.jsonl`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, log);

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;
console.log(`sessions:mask: ${relative(root, out)}: ${kb(statSync(input as string).size)} → ${kb(statSync(out).size)}, ${log.split("\n").filter(Boolean).length} records`);
for (const { rule, matches, values } of summary) {
  const name = rule.startsWith("local-") ? `${rule} (${(entries as { find: string }[])[Number(rule.slice(6)) - 1].find})` : rule;
  console.log(`  masked  ${name}: ${matches} matches, ${values} values`);
}
for (const { what, count } of removed) console.log(`  removed ${count} ${what}`);
