import type { SvgIconComponent } from "@mui/icons-material";
import DashboardCustomizeRoundedIcon from "@mui/icons-material/DashboardCustomizeRounded";
import PaletteRoundedIcon from "@mui/icons-material/PaletteRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import TerminalRoundedIcon from "@mui/icons-material/TerminalRounded";

import { ALL_SKILLS, skillPath } from "../../data/marketplace";
import type { LocalizedText } from "../../lib/localizedText";
import { pluginFolderId, type NavFolderId } from "./navFolders";

export type NavItem = {
  /** Route path, matched against `useLocation().pathname` for the active state. */
  to: string;
  /** i18n key. */
  labelKey: string;
  /** A data label (a skill's name) instead of chrome; `labelKey` still names its kind. */
  label?: LocalizedText;
  /** A draft, listed only in dev — marked. */
  draft?: boolean;
  icon: SvgIconComponent;
  /** The folder this screen hangs under in the sidebar — an id from `navFolders`. */
  folder: NavFolderId;
};

/**
 * Every screen in the sidebar, in one place. The sidebar builds its tree from
 * this rather than repeating a list item per route, so adding a screen is one
 * entry here plus the route in `routes.tsx` and a string in both catalogs.
 * A **function**, for the reason `navFolders` is one: a dev-only entry is a
 * spread gated on `import.meta.env.DEV`.
 */
export const navItems = (): readonly NavItem[] => [
  { to: "/", labelKey: "nav.marketplace", icon: StorefrontRoundedIcon, folder: "marketplace" },
  // A screen per skill, under its plugin's folder, named as written (data, not chrome).
  ...ALL_SKILLS.map(
    (skill): NavItem => ({ to: skillPath(skill), labelKey: "nav.skill", label: { en: skill.name }, icon: TerminalRoundedIcon, folder: pluginFolderId(skill.plugin) }),
  ),
  // Dev-only: the design gallery and the theme editor.
  ...(import.meta.env.DEV
    ? [
        { to: "/dev/design", labelKey: "nav.designSystem", icon: DashboardCustomizeRoundedIcon, folder: "development" },
        { to: "/dev/theme-editor", labelKey: "nav.themeEditor", icon: PaletteRoundedIcon, folder: "development" },
      ]
    : []),
];

/** The screens filed under one folder, in registration order. */
export const navItemsInFolder = (folder: NavFolderId): readonly NavItem[] => navItems().filter((item) => item.folder === folder);
