import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";

import { renderApp } from "../../test/renderApp";
import type { Marketplace } from "../../data/types";

/*
  A plugin and a skill the site has no words for (`content/`): they render
  from the repository alone — the plugin's line its listing's description,
  the skill's its description's first sentence, no features, no prompt to try
  and no session. The synced data, with stack's words taken out.
*/

vi.mock("../../generated/marketplace", async (importOriginal) => {
  const { MARKETPLACE } = await importOriginal<{ MARKETPLACE: Marketplace }>();
  return {
    MARKETPLACE: {
      ...MARKETPLACE,
      plugins: MARKETPLACE.plugins.map((plugin) =>
        plugin.name !== "stack"
          ? plugin
          : { ...plugin, tagline: undefined, skills: plugin.skills.map((skill) => ({ ...skill, words: undefined, session: undefined })) },
      ),
    },
  };
});

describe("without the site's words", () => {
  it("shows a plugin by its listing's description", async () => {
    const { MARKETPLACE } = await import("../../generated/marketplace");
    const stack = MARKETPLACE.plugins.find((plugin) => plugin.name === "stack")!;
    renderApp("/plugins");
    const card = await screen.findByRole("article", { name: "stack" });
    expect(card).toHaveTextContent(stack.listing.description);
  });

  it("shows a skill from its frontmatter: its first sentence as its line, its description, its command — and no features, prompt or session", async () => {
    renderApp("/plugins/stack/skills/survey");
    await screen.findByTestId("skill-stack-survey");
    const hero = screen.getByRole("region", { name: "survey" });
    expect(hero).toHaveTextContent("Survey a project and write its stack document, `stack.d/STACK.md` — what the project is");
    expect(screen.getByTestId("skill-description")).toHaveTextContent("never opens a secret file");
    expect(within(screen.getByTestId("skill-features")).queryAllByRole("heading", { level: 3 })).toHaveLength(0);
    expect(screen.queryByTestId("skill-try")).toBeNull();
    expect(screen.getByTestId("skill-no-session")).toBeInTheDocument();
    expect(screen.getByTestId("skill-invocation")).toHaveTextContent("/stack:survey");
  });
});
