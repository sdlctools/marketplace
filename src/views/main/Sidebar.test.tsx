import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";
import { Link, MemoryRouter } from "react-router";

import AppThemeWithLang from "../../theme/AppThemeWithLang";
import { expectNoAxeViolations } from "../../test/axe";
import SideBar from "./Sidebar";
import type { NavTreeNode } from "./navTree";

const renderAt = (path: string, tree?: NavTreeNode[], extra?: React.ReactNode, expandAll = false) =>
  render(
    <AppThemeWithLang>
      <MemoryRouter initialEntries={[path]}>
        <SideBar tree={tree} expandAll={expandAll} />
        {extra}
      </MemoryRouter>
    </AppThemeWithLang>,
  );

const nav = () => screen.getByRole("navigation", { name: "Main navigation" });
const folder = (name: string) => within(nav()).getByRole("button", { name });
const link = (name: string) => within(nav()).queryByRole("link", { name });

describe("the shipped sidebar", () => {
  // The plugins and each plugin are pages of their own: a link, and a chevron that opens or closes them.
  const chevron = (name: string) => within(nav()).getByRole("button", { name: new RegExp(`^(Open|Close) ${name}$`) });

  it("shows the top level: the Marketplace as one row, the Plugins (a page and a folder), the Development folder", () => {
    renderAt("/settings");
    expect(link("Marketplace")).toHaveAttribute("href", "/");
    expect(link("Plugins")).toHaveAttribute("href", "/plugins");
    expect(chevron("Plugins")).toHaveAttribute("aria-expanded", "false");
    expect(folder("Development")).toHaveAttribute("aria-expanded", "false");
    expect(link("stack")).toBeNull();
  });

  it("opens the chain marketplace → plugins → skills to the route's skill and marks it the current page", () => {
    renderAt("/plugins/stack/skills/survey");
    expect(chevron("Plugins")).toHaveAttribute("aria-expanded", "true");
    expect(chevron("stack")).toHaveAttribute("aria-expanded", "true");
    expect(link("survey")).toHaveAttribute("aria-current", "page");
    expect(link("build")).not.toHaveAttribute("aria-current");
    expect(link("stack")).toHaveAttribute("href", "/plugins/stack");
    expect(folder("Development")).toHaveAttribute("aria-expanded", "false");
  });

  it("marks a row current by an exact match only", () => {
    renderAt("/");
    expect(link("Marketplace")).toHaveAttribute("aria-current", "page");
    expect(link("Plugins")).not.toHaveAttribute("aria-current");
  });

  it("opens a plugin's page as its folder, its skills under it", () => {
    renderAt("/plugins/jira-sdlc");
    expect(link("jira-sdlc")).toHaveAttribute("aria-current", "page");
    expect(chevron("jira-sdlc")).toHaveAttribute("aria-expanded", "true");
    expect(link("jira-task-assigner")).toHaveAttribute("href", "/plugins/jira-sdlc/skills/jira-task-assigner");
  });

  it("opens one folder at a time, and a second click shuts it", async () => {
    const user = userEvent.setup();
    renderAt("/settings");
    await user.click(chevron("Plugins"));
    expect(chevron("Plugins")).toHaveAttribute("aria-expanded", "true");
    await user.click(folder("Development"));
    expect(folder("Development")).toHaveAttribute("aria-expanded", "true");
    expect(chevron("Plugins")).toHaveAttribute("aria-expanded", "false");
    await user.click(folder("Development"));
    expect(folder("Development")).toHaveAttribute("aria-expanded", "false");
  });

  it("follows a navigation to a screen under another folder", async () => {
    const user = userEvent.setup();
    renderAt("/plugins/stack/skills/build", undefined, <Link to="/dev/design">go to the gallery</Link>);
    expect(chevron("Plugins")).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("link", { name: "go to the gallery" }));
    expect(folder("Development")).toHaveAttribute("aria-expanded", "true");
    expect(chevron("Plugins")).toHaveAttribute("aria-expanded", "false");
  });

  it("has no WCAG A / AA violations, folders open", async () => {
    renderAt("/plugins/stack/skills/survey");
    await expectNoAxeViolations(nav());
  });
});

describe("a deeper tree", () => {
  const icon = FolderRoundedIcon;
  const tree: NavTreeNode[] = [
    {
      kind: "folder",
      id: "top",
      labelKey: "nav.plugins",
      icon,
      children: [
        {
          kind: "folder",
          id: "inner",
          labelKey: "nav.folders.development",
          icon,
          children: [{ kind: "screen", id: "/deep", labelKey: "nav.skill", icon, to: "/deep" }],
        },
      ],
    },
  ];

  it("opens every folder above a nested screen, and nests each level's rows as a list in its item", () => {
    renderAt("/deep", tree);
    expect(folder("Plugins")).toHaveAttribute("aria-expanded", "true");
    expect(folder("Development")).toHaveAttribute("aria-expanded", "true");
    const row = link("Skill")!;
    expect(row).toHaveAttribute("aria-current", "page");
    // ul > li > ul > li > ul > li > a
    expect(row.closest("li")?.parentElement?.closest("li")?.parentElement?.closest("li")).not.toBeNull();
  });

  it("closes a folder's descendants with it", async () => {
    const user = userEvent.setup();
    renderAt("/deep", tree);
    await user.click(folder("Plugins"));
    expect(folder("Plugins")).toHaveAttribute("aria-expanded", "false");
    await user.click(folder("Plugins"));
    expect(folder("Development")).toHaveAttribute("aria-expanded", "false");
  });

  it("with expandAll, opens every folder and toggles each on its own", async () => {
    const user = userEvent.setup();
    renderAt("/nowhere", tree, undefined, true);
    expect(folder("Plugins")).toHaveAttribute("aria-expanded", "true");
    expect(folder("Development")).toHaveAttribute("aria-expanded", "true");
    expect(link("Skill")).toHaveAttribute("href", "/deep");
    await user.click(folder("Development"));
    expect(folder("Development")).toHaveAttribute("aria-expanded", "false");
    expect(folder("Plugins")).toHaveAttribute("aria-expanded", "true");
  });
});
