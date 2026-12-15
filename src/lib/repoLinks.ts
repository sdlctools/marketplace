/**
 * **A repository's Markdown, read away from the repository** — where its
 * relative links and images point on GitHub, at one ref, so a README drawn
 * on this site leads where it led on GitHub (`MarkdownText`'s `urlTransform`).
 *
 * - A link to a file (`docs/a.md`, `../b.md`, `/LICENSE` from the repository's
 *   root) becomes its page: `https://github.com/<repo>/blob/<ref>/<path>`.
 * - An image becomes its raw file: `https://raw.githubusercontent.com/<repo>/<ref>/<path>`.
 * - A `#fragment`, an absolute URL (`https:`, `mailto:`…) and `//host` stay as written.
 *
 * `file` is the Markdown file's own path in the repository (`plugins/stack/README.md`).
 */
export const repoUrlTransform =
  ({ repo, ref, file }: { repo: string; ref: string; file: string }) =>
  (url: string, key: "href" | "src"): string => {
    const address = url.trim();
    if (address === "" || address.startsWith("#") || address.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(address)) return address;
    const cut = address.search(/[?#]/);
    const path = cut === -1 ? address : address.slice(0, cut);
    const rest = cut === -1 ? "" : address.slice(cut);
    const parts = path.startsWith("/") ? [] : file.split("/").slice(0, -1);
    for (const part of path.split("/")) {
      if (part === "" || part === ".") continue;
      if (part === "..") parts.pop();
      else parts.push(part);
    }
    const resolved = parts.join("/");
    return key === "src" ? `https://raw.githubusercontent.com/${repo}/${ref}/${resolved}${rest}` : `https://github.com/${repo}/blob/${ref}/${resolved}${rest}`;
  };
