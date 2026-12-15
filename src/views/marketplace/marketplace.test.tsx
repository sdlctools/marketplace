import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import i18n from "../../i18n";
import { expectNoAxeViolations, PAGE_STRUCTURE_RULES } from "../../test/axe";
import { renderApp } from "../../test/renderApp";
import { marketplace, pluginByName, PLUGINS, skillOf } from "../../data/marketplace";

/*
  The four views over the data `yarn sync` wrote from the pinned release:
  the marketplace, the plugins (the filter in the address), a plugin's page
  (its README drawn with its links on GitHub) and a skill's (its recorded
  session in the terminal, its SKILL.md, how to use it).
*/

vi.mock("mermaid", () => ({
  default: { initialize: vi.fn(), parse: vi.fn(async () => ({ diagramType: "flowchart-v2" })), render: vi.fn(async () => ({ svg: '<svg data-drawn="yes"></svg>' })) },
}));

const main = () => screen.getByRole("main");

describe("the marketplace (/)", () => {
  it("says what sdlctools is, its release, how to add it, and shows the plugins at a glance", async () => {
    renderApp("/");
    await screen.findByTestId("marketplace");
    expect(screen.getByRole("heading", { level: 1, name: "sdlctools" })).toBeInTheDocument();
    expect(main()).toHaveTextContent(marketplace.description);
    expect(screen.getByTestId("marketplace-release")).toHaveTextContent("Release v0.11.0");
    expect(screen.getByTestId("marketplace-release")).toHaveAttribute("href", "https://github.com/sdlctools/plugins/releases/tag/v0.11.0");
    const add = screen.getByTestId("marketplace-add");
    expect(within(add).getByText("/plugin marketplace add sdlctools/plugins")).toBeInTheDocument();
    expect(within(add).getByText("/plugin install jira-sdlc@sdlctools")).toBeInTheDocument();
    expect(within(add).getByText("/plugin install stack@sdlctools")).toBeInTheDocument();
    const cards = screen.getByTestId("marketplace-plugin-cards");
    for (const plugin of PLUGINS) {
      const card = within(cards).getByRole("article", { name: plugin.name });
      expect(within(card).getByRole("link", { name: plugin.name })).toHaveAttribute("href", `/plugins/${plugin.name}`);
    }
    expect(within(cards).getByRole("article", { name: "jira-sdlc" })).toHaveTextContent("v0.11.0 · 7 skills");
    expect(screen.getByTestId("marketplace-docs-link")).toHaveAttribute("href", "https://sdlctools.github.io/plugins/");
    await expectNoAxeViolations(document.documentElement, { enable: PAGE_STRUCTURE_RULES });
  });

  it("copies a command and says so", async () => {
    const user = userEvent.setup();
    renderApp("/");
    await screen.findByTestId("marketplace");
    await user.click(screen.getByRole("button", { name: "Copy: /plugin marketplace add sdlctools/plugins" }));
    expect(await navigator.clipboard.readText()).toBe("/plugin marketplace add sdlctools/plugins");
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("reads in Hebrew, right to left, the marketplace's own words as written", async () => {
    await i18n.changeLanguage("he");
    renderApp("/");
    await screen.findByTestId("marketplace");
    await waitFor(() => expect(document.documentElement).toHaveAttribute("dir", "rtl"));
    expect(screen.getByRole("heading", { level: 2, name: "הוספה ל-Claude Code" })).toBeInTheDocument();
    expect(main()).toHaveTextContent(marketplace.description);
  });
});

describe("the plugins (/plugins)", () => {
  it("is a card per plugin, with its version, category and keywords", async () => {
    renderApp("/plugins");
    await screen.findByTestId("plugins");
    expect(screen.getByRole("heading", { level: 1, name: "Plugins" })).toBeInTheDocument();
    const grid = screen.getByTestId("plugins-grid");
    const stack = within(grid).getByRole("article", { name: "stack" });
    expect(stack).toHaveTextContent("v0.11.0 · 2 skills");
    expect(stack).toHaveTextContent("development-workflow");
    expect(stack).toHaveTextContent("instances");
    expect(screen.getByText("2 plugins")).toBeInTheDocument();
    await expectNoAxeViolations(document.documentElement, { enable: PAGE_STRUCTURE_RULES });
  });

  it("keeps the search and the filters in the address", async () => {
    const user = userEvent.setup();
    const { router } = renderApp("/plugins?q=jira");
    await screen.findByTestId("plugins");
    expect(screen.getByRole("article", { name: "jira-sdlc" })).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "stack" })).toBeNull();
    await user.click(screen.getByTestId("plugins-clear"));
    await waitFor(() => expect(screen.getByRole("article", { name: "stack" })).toBeInTheDocument());
    expect(router.state.location.search).toBe("");
    await user.click(screen.getByRole("checkbox", { name: "instances" }));
    await waitFor(() => expect(screen.queryByRole("article", { name: "jira-sdlc" })).toBeNull());
    expect(router.state.location.search).toBe("?keyword=instances");
    await user.type(screen.getByRole("searchbox", { name: "Search plugins" }), "survey");
    await waitFor(() => expect(router.state.location.search).toBe("?q=survey&keyword=instances"));
    expect(screen.getByRole("article", { name: "stack" })).toBeInTheDocument();
  });

  it("drops a filter the marketplace doesn't have, and says when nothing matches", async () => {
    renderApp("/plugins?category=nope&q=zzzz");
    expect(await screen.findByTestId("plugins-empty")).toHaveTextContent("No plugin matches that.");
    expect(screen.queryByRole("article")).toBeNull();
  });
});

describe("a plugin's page (/plugins/:plugin)", () => {
  it("shows its words, version as written, install command, skills as cards and its README", async () => {
    renderApp("/plugins/jira-sdlc");
    await screen.findByTestId("plugin-jira-sdlc");
    await waitFor(() => expect(document.title).toBe("jira-sdlc — Plugin — sdlctools"));
    expect(screen.getByRole("heading", { level: 1, name: "jira-sdlc" })).toBeInTheDocument();
    expect(screen.getByTestId("plugin-version")).toHaveTextContent("v0.11.0");
    expect(main()).toHaveTextContent(pluginByName("jira-sdlc")!.tagline!);
    expect(screen.getByTestId("plugin-install-command")).toHaveTextContent("/plugin install jira-sdlc@sdlctools");
    expect(screen.getByTestId("plugin-source")).toHaveAttribute("href", "https://github.com/sdlctools/plugins/blob/v0.11.0/plugins/jira-sdlc");
    const skills = screen.getByTestId("plugin-skill-cards");
    expect(within(skills).getAllByRole("article")).toHaveLength(7);
    const assigner = within(skills).getByRole("article", { name: "jira-task-assigner" });
    expect(within(assigner).getByRole("link", { name: "jira-task-assigner" })).toHaveAttribute("href", "/plugins/jira-sdlc/skills/jira-task-assigner");
    expect(assigner).toHaveTextContent("/jira-sdlc:jira-task-assigner");
    expect(assigner).toHaveTextContent("A recorded session");
    expect(within(skills).getByRole("article", { name: "lead" })).not.toHaveTextContent("A recorded session");
    await expectNoAxeViolations(document.documentElement, { enable: PAGE_STRUCTURE_RULES });
  });

  it("draws the README with its headings' anchors, and its relative links on GitHub at the pinned ref", async () => {
    renderApp("/plugins/stack");
    const readme = await screen.findByTestId("plugin-readme");
    expect(within(readme).getByRole("heading", { level: 3, name: "stack: a working instance of the app in every checkout" })).toBeInTheDocument();
    // `skills/_shared/contract.md`, relative to plugins/stack/README.md.
    const contract = within(readme)
      .getAllByRole("link")
      .find((link) => link.getAttribute("href")?.endsWith("/skills/_shared/contract.md"));
    expect(contract).toHaveAttribute("href", "https://github.com/sdlctools/plugins/blob/v0.11.0/plugins/stack/skills/_shared/contract.md");
    expect(within(readme).getByRole("link", { name: /plugins\/stack\/README\.md/ })).toHaveAttribute("href", "https://github.com/sdlctools/plugins/blob/v0.11.0/plugins/stack/README.md");
  });

  it("lands the README's own table of contents on its headings", async () => {
    renderApp("/plugins/jira-sdlc");
    const readme = await screen.findByTestId("plugin-readme-text");
    const toc = within(readme).getByRole("link", { name: "Troubleshooting / FAQ" });
    expect(toc).toHaveAttribute("href", "#troubleshooting--faq");
    expect(readme.querySelector("#troubleshooting--faq")).toHaveTextContent("Troubleshooting / FAQ");
  });

  it("answers an unknown plugin with a way back to the plugins, out of the index", async () => {
    renderApp("/plugins/nope");
    await screen.findByTestId("plugin-not-found");
    expect(screen.getByRole("heading", { level: 1, name: "No such plugin" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All plugins" })).toHaveAttribute("href", "/plugins");
    await waitFor(() => expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex"));
  });
});

describe("a skill's page (/plugins/:plugin/skills/:skill)", () => {
  it("is the skills marketplace's page: the hero with its recorded session, what it does, the SKILL.md, how to use it", async () => {
    renderApp("/plugins/stack/skills/survey");
    await screen.findByTestId("skill-stack-survey");
    await waitFor(() => expect(document.title).toBe("survey — Skill — sdlctools"));
    const skill = skillOf(pluginByName("stack"), "survey")!;
    expect(screen.getByRole("heading", { level: 1, name: "survey" })).toBeInTheDocument();
    expect(main()).toHaveTextContent(skill.words!.tagline);
    // The trail: plugins → stack → survey.
    expect(within(screen.getByTestId("skill-trail")).getByRole("link", { name: "stack" })).toHaveAttribute("href", "/plugins/stack");
    // The recorded session, replayed in its terminal (its own chunk, and the log's).
    const session = await screen.findByTestId("skill-session");
    expect(within(session).getByRole("button", { name: /^(Play|Pause)$/ })).toBeInTheDocument();
    // What it does: its own description, then the site's three features.
    expect(screen.getByTestId("skill-description")).toHaveTextContent(skill.description);
    for (const feature of skill.words!.features) expect(screen.getByRole("heading", { level: 3, name: feature.title })).toBeInTheDocument();
    // The SKILL.md, its path in the repository, and its source on GitHub at the pinned ref.
    expect(screen.getByTestId("skill-md")).toHaveTextContent("plugins/stack/skills/survey/SKILL.md");
    expect(screen.getByTestId("skill-md-text")).toHaveTextContent("name: survey");
    expect(screen.getByTestId("skill-source")).toHaveAttribute("href", "https://github.com/sdlctools/plugins/blob/v0.11.0/plugins/stack/skills/survey/SKILL.md");
    // How to use it: the marketplace, the plugin, then its own command — only you start it.
    const use = screen.getByTestId("skill-use");
    expect(within(use).getByText("/plugin marketplace add sdlctools/plugins")).toBeInTheDocument();
    expect(within(use).getAllByText("/plugin install stack@sdlctools")).toHaveLength(1);
    expect(screen.getByTestId("skill-invocation")).toHaveTextContent("/stack:survey");
    expect(use).toHaveTextContent("Claude doesn't start this skill on its own");
    expect(screen.getByTestId("skill-try")).toHaveTextContent(skill.words!.tryPrompt);
    await expectNoAxeViolations(document.documentElement, { enable: PAGE_STRUCTURE_RULES });
  });

  it("shows a quiet empty state where the skill has no recorded session", async () => {
    renderApp("/plugins/jira-sdlc/skills/lead");
    await screen.findByTestId("skill-jira-sdlc-lead");
    expect(screen.getByTestId("skill-no-session")).toHaveTextContent("No recorded session of this skill yet.");
    expect(screen.queryByTestId("skill-session")).toBeNull();
  });

  it("shows the SKILL.md as text, numbered, or drawn as Markdown, and more of it on request", async () => {
    const user = userEvent.setup();
    renderApp("/plugins/stack/skills/build");
    await screen.findByTestId("skill-stack-build");
    expect(screen.getByTestId("skill-md-line-number-1")).toHaveTextContent("1");
    expect(screen.getAllByTestId("skill-md-line")[1]).toHaveTextContent("name: build");
    await user.click(screen.getByTestId("skill-md-expand"));
    expect(getComputedStyle(screen.getByTestId("skill-md-text")).maxHeight).toBe("720px");
    await user.click(within(screen.getByTestId("skill-md")).getByRole("button", { name: "Markdown" }));
    const rendered = await screen.findByTestId("skill-md-markdown");
    expect(rendered).not.toHaveTextContent("name: build");
    expect(within(rendered).getAllByRole("heading").length).toBeGreaterThan(0);
  });

  it("answers an unknown skill with a way back to its plugin, and an unknown plugin's with the plugins", async () => {
    const first = renderApp("/plugins/stack/skills/lead");
    await screen.findByTestId("skill-not-found");
    expect(screen.getByRole("link", { name: "Back to stack" })).toHaveAttribute("href", "/plugins/stack");
    first.unmount();
    renderApp("/plugins/nope/skills/survey");
    await screen.findByTestId("skill-not-found");
    expect(screen.getByRole("link", { name: "All plugins" })).toHaveAttribute("href", "/plugins");
  });
});
