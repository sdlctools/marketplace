import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import i18n from "../../i18n";
import { expectNoAxeViolations, PAGE_STRUCTURE_RULES } from "../../test/axe";
import { renderApp } from "../../test/renderApp";
import { stubNarrowViewport } from "../../test/viewport";
import { SHELL_FOOTER_HEIGHT_VAR } from "../../design-system/components/toolbars";
import { FOOTER_HEIGHT_PX } from "./Footer";
import { SHELL_OPTIONS } from "./shellOptions";

describe("the shell", () => {
  it("renders the header, the sidebar and one main — and no footer, which the boilerplate leaves off", () => {
    renderApp("/");
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "sdlctools" })).toHaveAttribute("href", "/");
    expect(SHELL_OPTIONS.footer).toBe(false);
    expect(screen.queryByRole("contentinfo")).toBeNull();
    expect(getComputedStyle(screen.getByTestId("layout-root")).getPropertyValue(SHELL_FOOTER_HEIGHT_VAR)).toBe("");
  });

  describe("with the footer turned on (SHELL_OPTIONS.footer)", () => {
    beforeEach(() => {
      SHELL_OPTIONS.footer = true;
    });
    afterEach(() => {
      SHELL_OPTIONS.footer = false;
    });

    it("shows the footer with the app's version, and publishes its height", () => {
      renderApp("/");
      expect(screen.getByRole("contentinfo")).toBeInTheDocument();
      // The legal pages' links come before it when the build has them (`views/legal/legalPages.test.tsx`).
      expect(screen.getByTestId("layout-footer-version")).toHaveTextContent(/^v\d+\.\d+\.\d+$/);
      expect(getComputedStyle(screen.getByTestId("layout-root")).getPropertyValue(SHELL_FOOTER_HEIGHT_VAR)).toBe(`${FOOTER_HEIGHT_PX}px`);
    });
  });

  it("titles the page from the route, and names main by it", async () => {
    renderApp("/plugins/jira-sdlc/skills/lead");
    await waitFor(() => expect(document.title).toBe("lead — Skill — sdlctools"));
    expect(screen.getByRole("main", { name: "lead — Skill" })).toBeInTheDocument();
  });

  it("adds the record a screen reports: a Settings tab", async () => {
    renderApp("/settings/appearance");
    await waitFor(() => expect(document.title).toBe("Appearance — Settings — sdlctools"));
  });

  it("has exactly one h1: the screen's own when it renders one", () => {
    renderApp("/");
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("sdlctools");
    expect(screen.queryByTestId("layout-page-heading")).toBeNull();
  });

  it("titles the page in Hebrew under Hebrew", async () => {
    await i18n.changeLanguage("he");
    renderApp("/plugins");
    await waitFor(() => expect(document.title).toBe("תוספים — sdlctools"));
  });

  it("answers an unknown address with the not-found page, inside the shell", async () => {
    renderApp("/no/such/page");
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe("Page not found — sdlctools"));
  });

  it("moves the focus to the new page's heading after a navigation", async () => {
    const user = userEvent.setup();
    renderApp("/");
    await user.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("link", { name: "Plugins" }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Plugins" })).toHaveFocus());
  });

  it("sends the skip link's focus to main", async () => {
    const user = userEvent.setup();
    renderApp("/");
    await user.click(screen.getByRole("link", { name: "Skip to main content" }));
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("toggles the colour scheme from the header", async () => {
    const user = userEvent.setup();
    renderApp("/");
    const toggle = await screen.findByRole("button", { name: "Toggle light and dark mode" });
    await user.click(toggle);
    await waitFor(() => expect(document.documentElement).toHaveAttribute("data-mui-color-scheme", "dark"));
    await user.click(toggle);
    await waitFor(() => expect(document.documentElement).toHaveAttribute("data-mui-color-scheme", "light"));
  });

  it("has a page's structure and no WCAG A / AA violations", async () => {
    renderApp("/plugins/stack");
    await expectNoAxeViolations(document.documentElement, { enable: PAGE_STRUCTURE_RULES });
  });
});

describe("under the breakpoint", () => {
  it("puts the sidebar in a drawer the header opens, and closes it on a navigation", async () => {
    stubNarrowViewport();
    const user = userEvent.setup();
    const { router } = renderApp("/");
    expect(screen.queryByRole("navigation", { name: "Main navigation" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const drawer = await screen.findByRole("dialog", { name: "Main navigation" });
    await user.click(within(drawer).getByRole("link", { name: "Plugins" }));

    expect(router.state.location.pathname).toBe("/plugins");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Main navigation" })).toBeNull());
  });

  it("keeps the brand name as the home link's accessible name", () => {
    stubNarrowViewport();
    renderApp("/");
    expect(screen.getByRole("link", { name: "sdlctools" })).toBeInTheDocument();
  });
});

describe("the front page", () => {
  it("is the marketplace: a card per plugin, linked to its page", async () => {
    renderApp("/");
    const main = screen.getByRole("main");
    expect(within(main).getByRole("link", { name: "jira-sdlc" })).toHaveAttribute("href", "/plugins/jira-sdlc");
    expect(within(main).getByRole("link", { name: "stack" })).toHaveAttribute("href", "/plugins/stack");
    // Settings is the app's own chrome, not a section.
    expect(within(main).queryByRole("link", { name: "Settings" })).toBeNull();
  });

  it("is reached from the not-found page", async () => {
    const user = userEvent.setup();
    const { router } = renderApp("/nope");
    await act(() => user.click(screen.getByRole("link", { name: "Go to the marketplace" })));
    expect(router.state.location.pathname).toBe("/");
  });
});
