import type { SvgIconComponent } from "@mui/icons-material";
import ConstructionRoundedIcon from "@mui/icons-material/ConstructionRounded";
import ExtensionRoundedIcon from "@mui/icons-material/ExtensionRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";

import { PLUGINS, pluginPath } from "../../data/marketplace";
import type { LocalizedText } from "../../lib/localizedText";

/**
 * Folders are the groupings in the sidebar. Each screen names exactly one of
 * them in `NavItem.folder`; the folder itself is an id with a name and an
 * icon. Routes stay global — a folder is an organisational overlay over
 * `routes.tsx`, not a route of its own, so nothing here appears in a URL.
 */
export type NavFolderId = string;

export type NavFolder = {
  id: NavFolderId;
  /** i18n key. */
  labelKey: string;
  /** A data label instead of chrome; `labelKey` still names its kind. */
  label?: LocalizedText;
  icon: SvgIconComponent;
  /** The folder is a page of its own as well as a grouping. */
  to?: string;
  /** Sub-folders. A folder may carry these *and* screens of its own. */
  children?: NavFolder[];
  /** The folder is one destination: its single screen under the folder's own name. */
  singleEntry?: boolean;
  /** A top-level folder rendered at the sidebar's foot, under a divider. */
  pinToBottom?: boolean;
  /** The folder stays a folder whatever it holds. */
  keepFolder?: boolean;
};

/** A plugin's folder id: its skills hang under it (`navItems`). */
export const pluginFolderId = (plugin: string): NavFolderId => `plugin:${plugin}`;

/** The folder tree, top to bottom. **A function, not a constant**, so a dev-only folder can be gated on `import.meta.env.DEV`. */
export const navFolders = (): readonly NavFolder[] => [
  // The marketplace's front page: one row, straight to `/`.
  { id: "marketplace", labelKey: "nav.marketplace", icon: StorefrontRoundedIcon, singleEntry: true },
  // The plugins (`/plugins`), each a page of its own (`/plugins/<name>`) holding its skills — marketplace → plugins → skills.
  {
    id: "plugins",
    labelKey: "nav.plugins",
    icon: ExtensionRoundedIcon,
    to: "/plugins",
    keepFolder: true,
    children: PLUGINS.map((plugin) => ({
      id: pluginFolderId(plugin.name),
      labelKey: "nav.plugin",
      label: { en: plugin.name },
      icon: ExtensionRoundedIcon,
      to: pluginPath(plugin),
      keepFolder: true,
    })),
  },
  // The Development section — dev-only: the design gallery and the theme editor (`routes.tsx`'s `devRoutes`).
  ...(import.meta.env.DEV ? [{ id: "development", labelKey: "nav.folders.development", icon: ConstructionRoundedIcon }] : []),
  // Settings is not here: it is the app's own chrome, an icon in the header (`Layout.tsx`).
];
