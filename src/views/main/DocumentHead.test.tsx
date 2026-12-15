import { afterEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";

import { renderApp } from "../../test/renderApp";
import en from "../../locales/en";

/*
  The document's head, as the shell renders it (`DocumentHead.tsx`, React 19
  hoisting each tag into `<head>`): what every page gets, what a route's
  `handle.meta` adds, in both languages, with and without the
  site's address (`VITE_SITE_URL`).
*/

vi.mock("mermaid", () => ({
  default: { initialize: vi.fn(), parse: vi.fn(async () => ({})), render: vi.fn(async () => ({ svg: "<svg></svg>" })) },
}));

const content = (selector: string): string | null | undefined => document.head.querySelector<HTMLMetaElement>(selector)?.content;
const all = (selector: string): string[] => [...document.head.querySelectorAll<HTMLMetaElement>(selector)].map((tag) => tag.content);
const hrefs = (selector: string) =>
  [...document.head.querySelectorAll<HTMLLinkElement>(selector)].map((link) => [link.hreflang || null, link.getAttribute("href")]);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the document's head", () => {
  it("gives a screen with nothing of its own the app's description, the site's share image words, and its name", async () => {
    renderApp("/plugins");
    await waitFor(() => expect(document.title).toBe("Plugins — sdlctools"));
    expect(document.head.querySelectorAll("title")).toHaveLength(1);
    expect(content('meta[name="description"]')).toBe(en.app.description);
    expect(content('meta[property="og:type"]')).toBe("website");
    expect(content('meta[property="og:title"]')).toBe("Plugins");
    expect(content('meta[property="og:site_name"]')).toBe("sdlctools");
    expect(content('meta[property="og:locale"]')).toBe("en_US");
    expect(all('meta[property="og:locale:alternate"]')).toEqual(["he_IL"]);
    expect(content('meta[name="twitter:card"]')).toBe("summary");
    // No site address in the tests: nothing absolute.
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.head.querySelector('meta[property="og:image"]')).toBeNull();
  });

  it("names the site on the front page", async () => {
    renderApp("/");
    await waitFor(() => expect(content('meta[property="og:title"]')).toBe("sdlctools"));
  });

  it("describes a plugin's and a skill's page by its own name and line, and leaves an unknown one out of the index", async () => {
    const first = renderApp("/plugins/stack");
    await waitFor(() => expect(content('meta[property="og:title"]')).toBe("stack"));
    expect(content('meta[name="description"]')).toMatch(/\.\/stack/);
    first.unmount();
    const second = renderApp("/plugins/stack/skills/survey");
    await waitFor(() => expect(content('meta[property="og:title"]')).toBe("survey"));
    expect(document.title).toBe("survey — Skill — sdlctools");
    second.unmount();
    renderApp("/plugins/stack/skills/nope");
    await waitFor(() => expect(content('meta[name="robots"]')).toBe("noindex"));
  });

  it("with VITE_SITE_URL, writes the canonical, the alternates and the site's share image, absolute", async () => {
    vi.stubEnv("VITE_SITE_URL", "https://example.org");
    renderApp("/plugins");
    await waitFor(() => expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://example.org/plugins/"));
    expect(hrefs('link[rel="alternate"]')).toEqual([
      ["en", "https://example.org/plugins/"],
      ["he", "https://example.org/he/plugins/"],
      ["x-default", "https://example.org/plugins/"],
    ]);
    expect(content('meta[property="og:url"]')).toBe("https://example.org/plugins/");
    expect(content('meta[property="og:image"]')).toMatch(/^https:\/\/example\.org\/.*default.*\.png(\?.*)?$/);
    expect(content('meta[property="og:image:alt"]')).toBe(en.app.shareImageAlt);
    expect(content('meta[name="twitter:card"]')).toBe("summary_large_image");
  });

});
