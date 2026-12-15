import { describe, expect, it } from "vitest";

import { repoUrlTransform } from "./repoLinks";

describe("repoUrlTransform", () => {
  const transform = repoUrlTransform({ repo: "sdlctools/plugins", ref: "v0.10.0", file: "plugins/stack/README.md" });

  it("points a relative link at the file's page on GitHub, at the ref", () => {
    expect(transform("skills/_shared/contract.md", "href")).toBe("https://github.com/sdlctools/plugins/blob/v0.10.0/plugins/stack/skills/_shared/contract.md");
    expect(transform("./skills/build/SKILL.md#steps", "href")).toBe("https://github.com/sdlctools/plugins/blob/v0.10.0/plugins/stack/skills/build/SKILL.md#steps");
    expect(transform("../jira-sdlc/README.md", "href")).toBe("https://github.com/sdlctools/plugins/blob/v0.10.0/plugins/jira-sdlc/README.md");
    expect(transform("/LICENSE", "href")).toBe("https://github.com/sdlctools/plugins/blob/v0.10.0/LICENSE");
  });

  it("points a relative image at its raw file", () => {
    expect(transform("docs/diagram.png", "src")).toBe("https://raw.githubusercontent.com/sdlctools/plugins/v0.10.0/plugins/stack/docs/diagram.png");
  });

  it("leaves a fragment, an absolute address and another host's as written", () => {
    expect(transform("#quick-start", "href")).toBe("#quick-start");
    expect(transform("https://sdlctools.github.io/plugins/", "href")).toBe("https://sdlctools.github.io/plugins/");
    expect(transform("mailto:someone@example.org", "href")).toBe("mailto:someone@example.org");
    expect(transform("//cdn.example.org/a.png", "src")).toBe("//cdn.example.org/a.png");
  });
});
