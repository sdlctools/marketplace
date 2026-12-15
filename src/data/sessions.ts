/*
  **The recorded sessions** — `content/sessions/**.jsonl`, masked copies of
  real runs (`yarn sessions:mask`, `docs/sessions-review.md`). Each is its own
  chunk, loaded when a skill's page plays it, so no page carries another's.
  A skill names its session by its path under `content/` (`MarketplaceSkill.session`).
*/

const LOGS = import.meta.glob<string>("../../content/sessions/**/*.jsonl", { query: "?raw", import: "default" });

type Tracked = Promise<string> & { status?: "fulfilled" | "rejected"; value?: string };
const loaded = new Map<string, Tracked>();

/**
 * A session's log text, loaded once and kept. The promise carries its outcome
 * (`status`, `value`), so React's `use()` reads a settled one without suspending again.
 */
export const loadSession = (path: string): Promise<string> => {
  let promise = loaded.get(path);
  if (promise === undefined) {
    const load = LOGS[`../../content/${path}`];
    const started: Tracked = load === undefined ? Promise.reject(new Error(`no session at content/${path}`)) : load();
    started.then(
      (value) => Object.assign(started, { status: "fulfilled", value }),
      () => Object.assign(started, { status: "rejected" }),
    );
    loaded.set(path, started);
    promise = started;
  }
  return promise;
};

/** Whether the build has a session at this path. */
export const hasSession = (path: string): boolean => `../../content/${path}` in LOGS;
