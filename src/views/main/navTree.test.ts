import { describe, expect, it } from "vitest";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";

import { navItems } from "./navItems";
import { navFolders } from "./navFolders";
import {
  allFolderIds,
  buildNavTree,
  collapseLeafCategories,
  folderChain,
  folderContents,
  folderPath,
  foldSingleEntryFolders,
  navLabelOf,
  navTree,
  type NavTreeNode,
} from "./navTree";

const icon = FolderRoundedIcon;

/** A fixture three levels deep: a top folder with a sub-folder (two screens) and a leaf sub-folder (one screen). */
const folders = [
  {
    id: "top",
    labelKey: "top",
    icon,
    children: [
      { id: "group", labelKey: "group", icon },
      { id: "leaf", labelKey: "leaf", icon },
      { id: "kept", labelKey: "kept", icon, keepFolder: true },
    ],
  },
  { id: "single", labelKey: "single", icon, singleEntry: true },
  { id: "pinned", labelKey: "pinned", icon, pinToBottom: true },
];
const screens: Record<string, { to: string; labelKey: string; icon: typeof icon }[]> = {
  top: [{ to: "/top", labelKey: "s.top", icon }],
  group: [
    { to: "/group/a", labelKey: "s.a", icon },
    { to: "/group/b", labelKey: "s.b", icon },
  ],
  leaf: [{ to: "/leaf", labelKey: "s.leaf", icon }],
  kept: [{ to: "/kept", labelKey: "s.kept", icon }],
  single: [{ to: "/single", labelKey: "s.single", icon }],
  pinned: [{ to: "/pinned", labelKey: "s.pinned", icon }],
};
const built = () => buildNavTree(folders, (id) => screens[id] ?? []);
const tree = () => collapseLeafCategories(foldSingleEntryFolders(built()));

const ids = (nodes: readonly NavTreeNode[] = []) => nodes.map((node) => `${node.kind}:${node.id}`);

describe("buildNavTree", () => {
  it("orders a folder's sub-folders before its own screens", () => {
    const [top] = built();
    expect(ids(top.children)).toEqual(["folder:group", "folder:leaf", "folder:kept", "screen:/top"]);
  });

  it("carries the folder flags", () => {
    const [, single, pinned] = built();
    expect(single.singleEntry).toBe(true);
    expect(pinned.pinToBottom).toBe(true);
  });
});

describe("the folds", () => {
  it("draws a single-entry top-level folder as its screen, under the folder's name", () => {
    const single = tree()[1];
    expect(single).toMatchObject({ kind: "screen", id: "/single", to: "/single", labelKey: "single" });
  });

  it("draws a sub-folder holding one screen as that screen, unless it is kept", () => {
    const [top] = tree();
    expect(ids(top.children)).toEqual(["folder:group", "screen:/leaf", "folder:kept", "screen:/top"]);
  });

  it("leaves a top-level folder with one screen a folder unless it is single-entry", () => {
    const pinned = tree()[2];
    expect(pinned.kind).toBe("folder");
  });
});

describe("folderPath and folderChain", () => {
  it("lists the folders above a screen, top down", () => {
    expect(folderPath("/group/b", tree())).toEqual(["top", "group"]);
    expect(folderPath("/leaf", tree())).toEqual(["top"]);
  });

  it("is empty for a path that is no screen, and for a folded top-level screen", () => {
    expect(folderPath("/nowhere", tree())).toEqual([]);
    expect(folderPath("/single", tree())).toEqual([]);
  });

  it("lists a folder's chain including itself", () => {
    expect(folderChain("group", tree())).toEqual(["top", "group"]);
    expect(folderChain("top", tree())).toEqual(["top"]);
    expect(folderChain("nope", tree())).toEqual([]);
  });
});

describe("folderContents and allFolderIds", () => {
  it("is a folder's screens without the folder itself", () => {
    const contents = folderContents("plugins");
    expect(contents.map((node) => node.id)).toEqual(["plugin:jira-sdlc", "plugin:stack"]);
    expect(allFolderIds(contents)).toEqual(["plugin:jira-sdlc", "plugin:stack"]);
    expect(folderContents("plugin:stack", contents).map((node) => node.id)).toEqual(["/plugins/stack/skills/build", "/plugins/stack/skills/survey"]);
    expect(folderContents("nope")).toEqual([]);
  });
});

describe("data labels, drafts and destination folders", () => {
  /* A folder that is a page of its own, holding a sub-folder (a page too) with one screen — the plugins' shape. */
  const blogFolders = [
    {
      id: "blog",
      labelKey: "nav.plugins",
      icon,
      to: "/blog",
      children: [{ id: "blog/guides", labelKey: "nav.plugins", label: { en: "Guides", he: "מדריכים" }, icon, to: "/blog/guides" }],
    },
  ];
  const blogScreens: Record<string, { to: string; labelKey: string; label?: { en: string; he?: string }; draft?: boolean; icon: typeof icon }[]> = {
    "blog/guides": [{ to: "/blog/guides/one", labelKey: "nav.skill", label: { en: "One" }, draft: true, icon }],
  };
  const blogTree = () => collapseLeafCategories(foldSingleEntryFolders(buildNavTree(blogFolders, (id) => blogScreens[id] ?? [])));

  it("carries a node's data label, its draft flag and a folder's own route", () => {
    const [blog] = blogTree();
    expect(blog).toMatchObject({ kind: "folder", id: "blog", to: "/blog" });
    const [guides] = blog.children!;
    expect(guides).toMatchObject({ kind: "folder", label: { en: "Guides", he: "מדריכים" }, to: "/blog/guides" });
    expect(guides.children![0]).toMatchObject({ kind: "screen", label: { en: "One" }, draft: true });
  });

  it("never folds a destination folder into its one screen", () => {
    expect(blogTree()[0].children!.map((node) => `${node.kind}:${node.id}`)).toEqual(["folder:blog/guides"]);
  });

  it("opens a destination folder's chain on its own page, the folder included", () => {
    expect(folderPath("/blog", blogTree())).toEqual(["blog"]);
    expect(folderPath("/blog/guides", blogTree())).toEqual(["blog", "blog/guides"]);
    expect(folderPath("/blog/guides/one", blogTree())).toEqual(["blog", "blog/guides"]);
  });

  it("names a node by its data label in the reader's language, else English, else by its catalog key", () => {
    const t = (key: string) => `t(${key})`;
    expect(navLabelOf({ labelKey: "x", label: { en: "Guides", he: "מדריכים" } }, t, "he")).toEqual({ text: "מדריכים", language: "he" });
    expect(navLabelOf({ labelKey: "x", label: { en: "One" } }, t, "he")).toEqual({ text: "One", language: "en" });
    expect(navLabelOf({ labelKey: "nav.plugins" }, t, "he")).toEqual({ text: "t(nav.plugins)", language: "he" });
  });
});

describe("the shipped tree", () => {
  it("files every screen under a folder that exists", () => {
    const folderIds = new Set<string>();
    const walk = (list: ReturnType<typeof navFolders>) =>
      list.forEach((folder) => {
        folderIds.add(folder.id);
        walk(folder.children ?? []);
      });
    walk(navFolders());
    for (const item of navItems()) expect(folderIds, item.to).toContain(item.folder);
  });

  it("lists every screen once", () => {
    const routes = navItems().map((item) => item.to);
    expect(new Set(routes).size).toBe(routes.length);
  });

  it("is the Marketplace as one row, the Plugins, then Development (dev-only); Settings is not in it", () => {
    const shipped = navTree();
    // Vitest runs with `import.meta.env.DEV` on, so the dev-only folder is there.
    expect(ids(shipped)).toEqual(["screen:/", "folder:plugins", "folder:development"]);
    // marketplace → plugins → skills: each plugin a page of its own, its skills under it.
    expect(folderPath("/plugins")).toEqual(["plugins"]);
    expect(folderPath("/plugins/stack")).toEqual(["plugins", "plugin:stack"]);
    expect(folderPath("/plugins/stack/skills/survey")).toEqual(["plugins", "plugin:stack"]);
    expect(folderPath("/plugins/jira-sdlc/skills/lead")).toEqual(["plugins", "plugin:jira-sdlc"]);
    expect(folderPath("/")).toEqual([]);
    expect(folderPath("/dev/design")).toEqual(["development"]);
  });

});
