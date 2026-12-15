# Recorded sessions: review before publishing

The skill pages replay five real runs of the plugins (the jira-sdlc web app's headless runs, 2026-12-15, on the
conversationjs project). The site uses **masked copies** in `content/sessions/`; the originals in
`~/.claude/projects/` were only read, never changed. **Nothing is published.** Read each copy (or this list) and
say what to keep, drop or mask further before the site goes out.

## How they were masked

`yarn sessions:mask <original.jsonl> <plugin>/<skill>` (`scripts/mask-session.ts`, `@conversationjs/redact` 0.1.6):

- the library's secret rules (provider keys, Bearer/Basic credentials, `user:password@`, secret-sounding assignments
  and flags, PEM keys), plus three of the site's own: Atlassian API tokens (`ATATT…`/`ATCTT…`), Jira account ids
  (`712020:<uuid>`, also URL-encoded) and Jira cloud ids (`api.atlassian.com/ex/jira/<id>`), Gravatar hashes;
- every email address (`[redacted: email N]`), except Claude's co-author line `noreply@anthropic.com`;
- home folders shown as `~` (`/home/<user>/…` → `~/…`, also Claude Code's dash-encoded folder names);
- `viewableOnly`: only the records and fields the player reads — API requests and their blobs, attachments,
  `session-owner` (account and organisation ids), data-flow, queue and last-prompt records are gone;
- thinking blocks emptied;
- the private values in `session-masks.local.yaml` (gitignored): the user name → `user`, the user's real name and its
  parts → `[name]`, the email handle → `user`, the Jira site host → `example.atlassian.net`.

Then each copy was searched by hand for: the user name, the real name and handle, `gmail`, any email, `*.atlassian.net`,
Atlassian/GitHub/Anthropic/Slack/AWS token prefixes, `BEGIN … PRIVATE`, `/home/`, `/Users/`, credential profile
paths, `.local.env` content, `JIRA_API_TOKEN`/`GH_TOKEN`/`GITHUB_TOKEN` values, Jira `accountId`, Gravatar and API
URLs, IP addresses and every `http(s)://` host. After the last masking run none of the private values appears in any
copy (0 matches each).

## Per log

| Skill | Run | Original (session id) | Original size | Copy | Records | Replay (at the page's 2×) |
| --- | --- | --- | --- | --- | --- | --- |
| jira-sdlc: jira-task-assigner | 760, plans CVJ-106 | `347a4720-297a-4f3d-9f23-102758cb2d0f` | 517 KB | 128 KB | 38 | ~16 s |
| jira-sdlc: jira-task-executor | 761, implements CVJ-106 | `d52c729b-38a8-435b-8f34-4f7c23965b19` | 1304 KB | 422 KB | 206 | ~85 s |
| jira-sdlc: jira-task-reviewer | 762, reviews CVJ-106 | `69e0ca45-9c7d-402a-afc3-31d62d811b18` | 1026 KB | 312 KB | 115 | ~47 s |
| stack: survey | 758, conversationjs | `24204064-a266-4752-aefd-0779ba3ae69f` | 622 KB | 201 KB | 45 | ~18 s |
| stack: build | 759, conversationjs | `b1d38861-71b1-45ea-ae96-8e640795b0aa` | 826 KB | 376 KB | 69 | ~29 s |

What was masked in each (matches, distinct values):

- **jira-task-assigner** (`content/sessions/jira-sdlc/jira-task-assigner.jsonl`): user name 71 (1), home 71, email
  handle 6, emails 6 (2: the role accounts' aliases), Jira host 4.
- **jira-task-executor** (`…/jira-task-executor.jsonl`): user name 336, home 330 (3 folders), email handle 6, emails 6,
  Jira host 5, Jira account ids 16 (2), Jira cloud id 26 (1), Gravatar hash 32 (1: the assigner account's avatar).
- **jira-task-reviewer** (`…/jira-task-reviewer.jsonl`): user name 191, home 195, email handle 2, emails 4 (2), Jira
  host 4, Jira cloud id 12.
- **survey** (`content/sessions/stack/survey.jsonl`): user name 139, home 89, Jira host 2, one `secret-assignment`
  (2 matches): `API_KEY=…` in a CI step's test string, a false alarm masked anyway.
- **build** (`…/stack/build.jsonl`): user name 289, home 144 (2 folders).

## Left in, for you to decide

- **Folder layout**: paths like `~/projects/sdlctools/conversationjs`, `~/projects/conversationjs-worktrees/…` and the
  plugin checkout `~/src/skills-dev/jira-sdlc/jira-sdlc-plugin/…` (6–43 times per log). No user name, but they show
  how this machine is organised.
- **`sdlctools-bot`**, the GitHub login the agents' token authenticates as (statuscheck's `gh_auth` row): 2 each in the
  assigner and the executor, 5 in the reviewer. It's the org's bot account; mask it if it shouldn't be named.
- **What the runs cost**: each log's last record keeps `totalCostUSD` (0.60, 2.34, 0.86, 0.95, 1.50 USD) and
  `modelUsage`; the player's stats read them. Models: Opus for four runs, Sonnet for the reviewer.
- **The web app's run prompt**: each run opens with the app's headless prompt, including `backlog-request=86` and the
  request's text (about conversationjs's sessions switch), Jira issue key CVJ-106, ids of Jira issue 22338 and its
  comments, run numbers, local ports (127.0.0.1:23137, :23151, :5180), branch names and commit SHAs of the public
  conversationjs repository. None is personal; all are internal detail.
- **Credential file names, not contents**: `.jst/jira-sdlc-tools.local.env` and the credential profile path appear as
  names (the skills' own instructions, `git status` lines, a `.gitignore` printed by the survey, statuscheck's
  `env_local … present` and `credentials … profile` rows). Their contents never appear: the one place the survey
  prints `.jst/` files, the file shown after the `.gitignore` is the committed, secret-free `jira-sdlc-tools.env`
  (its `JIRA_ACCOUNT_URL` now `example.atlassian.net`; `JST_CREDENTIALS=sdlctools` is a profile name, not a secret).
- **Session and record ids** (UUIDs) are kept; they identify nothing outside the logs.

## Size

All five replay well: 16–85 s each at the page's 2×, played once (the restart button replays it). The executor's is the longest (206 records, ~85 s);
if that is too long for a hero, a trim that keeps it honest would be to start it at the implementation
(`startAt`, or a copy cut before the first Read of the issue) — not done: say if you want it.
