/**
 * **A heading's id, as GitHub makes it** — lower case, punctuation and
 * symbols dropped, each space a hyphen (`Troubleshooting / FAQ` →
 * `troubleshooting--faq`) — so a document's own `#anchor` links, written for
 * GitHub, land on its headings here too. A repeated slug gets `-1`, `-2`…,
 * as GitHub numbers them.
 */
export const headingSlugger = () => {
  const seen = new Map<string, number>();
  return (text: string): string => {
    const base = text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
      .replace(/ /g, "-");
    const count = seen.get(base);
    seen.set(base, (count ?? -1) + 1);
    return count === undefined ? base : `${base}-${count + 1}`;
  };
};

type MdNode = { type: string; value?: string; depth?: number; children?: MdNode[]; data?: { hProperties?: Record<string, unknown> } };

const textOf = (node: MdNode): string => node.value ?? (node.children ?? []).map(textOf).join("");

/** The remark plugin: every heading gets its GitHub id, numbered per document. */
export function remarkHeadingIds() {
  return (tree: MdNode) => {
    const slug = headingSlugger();
    const walk = (node: MdNode) => {
      if (node.type === "heading") {
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id: slug(textOf(node)) } };
        return;
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}
