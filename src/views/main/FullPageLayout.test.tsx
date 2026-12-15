import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Link, RouterProvider } from "react-router";

import i18n from "../../i18n";
import AppThemeWithLang from "../../theme/AppThemeWithLang";
import { expectNoAxeViolations, PAGE_STRUCTURE_RULES } from "../../test/axe";
import { stubNarrowViewport } from "../../test/viewport";
import Typography from "@mui/material/Typography";
import { useTranslation } from "react-i18next";
import { useOwnPageHeading } from "./pageTitle";

/** A standalone page's screen for this test: its own `h1`, like a sign-in page. */
const SignInScreen = () => {
  const { t } = useTranslation();
  useOwnPageHeading();
  return (
    <div data-testid="sign-in-card">
      <Typography component="h1" variant="h4">{t("pages.plugins")}</Typography>
    </div>
  );
};
import { FullPageLayout } from "./FullPageLayout";

/*
  The layout with no sidebar (`FullPageLayout.tsx`), rendered directly with
  a stand-in screen under it: no shipped route uses it today, it stays for
  a standalone page of the site's own.
*/
const renderFullPage = (path = "/templates/sign-in") => {
  const router = createMemoryRouter(
    [
      {
        element: <FullPageLayout />,
        children: [
          { path: "/", element: <Link to="/templates/sign-in">Go to sign in</Link>, handle: { title: "pages.marketplace" } },
          { path: "/templates/sign-in", element: <SignInScreen />, handle: { title: "pages.plugins" } },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <AppThemeWithLang>
      <RouterProvider router={router} />
    </AppThemeWithLang>,
  );
  return router;
};

describe("a page with no sidebar", () => {
  it("has a header with the brand, the language and light / dark — and no sidebar, no Settings", () => {
    renderFullPage();
    const header = screen.getByRole("banner");
    expect(within(header).getByRole("link", { name: "sdlctools" })).toHaveAttribute("href", "/");
    expect(within(header).getByRole("button", { name: "Toggle light and dark mode" })).toBeInTheDocument();
    expect(within(header).getByRole("combobox", { name: "Switch language" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Main navigation" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Settings" })).toBeNull();
    expect(screen.queryByTestId("layout-sidebar-container")).toBeNull();
  });

  it("titles the page from the route, names main by it, and has the screen's one h1", async () => {
    renderFullPage();
    await waitFor(() => expect(document.title).toBe("Plugins — sdlctools"));
    expect(screen.getByRole("main", { name: "Plugins" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Plugins"]);
    expect(screen.queryByTestId("layout-page-heading")).toBeNull();
  });

  it("titles the page in Hebrew under Hebrew, right to left", async () => {
    await i18n.changeLanguage("he");
    renderFullPage();
    await waitFor(() => expect(document.title).toBe("תוספים — sdlctools"));
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(screen.getByRole("heading", { level: 1, name: "תוספים" })).toBeInTheDocument();
  });

  it("moves the focus to the page's heading when a link brings the reader to it, and back", async () => {
    const user = userEvent.setup();
    renderFullPage("/");
    await user.click(screen.getByRole("link", { name: "Go to sign in" }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Plugins" })).toHaveFocus());
    await user.click(screen.getByRole("link", { name: "sdlctools" }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Marketplace" })).toHaveFocus());
  });

  it("leaves the focus alone on the first load", async () => {
    renderFullPage();
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(document.body).toHaveFocus();
  });

  it("sends the skip link's focus to main", async () => {
    const user = userEvent.setup();
    renderFullPage();
    await user.click(screen.getByRole("link", { name: "Skip to main content" }));
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("keeps the brand name as the home link's name under the breakpoint", () => {
    stubNarrowViewport();
    renderFullPage();
    expect(screen.getByRole("link", { name: "sdlctools" })).toBeInTheDocument();
  });

  it("has a page's structure and no WCAG A / AA violations", async () => {
    renderFullPage();
    await expectNoAxeViolations(document.documentElement, { enable: PAGE_STRUCTURE_RULES });
  });
});
