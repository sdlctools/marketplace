import { use } from "react";
import { TranscriptPlayer } from "@conversationjs/react";
import "@conversationjs/react/styles.css";
import Box from "@mui/material/Box";
import { useTheme, type Theme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";

import { paletteVar } from "../../design-system/theme";
import { loadSession } from "../../data/sessions";

/** The library's colours from the app's palette, so the window follows light and dark. */
const terminalColours = (theme: Theme) => {
  const colour = (key: string) => paletteVar(theme, key);
  const tint = (key: string, percent: number) => `color-mix(in srgb, ${colour(key)} ${percent}%, transparent)`;
  return {
    "--cvj-bg": colour("background.paper"),
    "--cvj-titlebar-bg": colour("background.sunken"),
    "--cvj-fg": colour("text.primary"),
    "--cvj-dim": colour("text.secondary"),
    "--cvj-border": colour("divider"),
    "--cvj-accent": colour("warning.main"),
    "--cvj-accent-light": colour("text.primary"),
    "--cvj-success": colour("success.main"),
    "--cvj-error": colour("error.main"),
    "--cvj-prompt-bg": colour("action.selected"),
    "--cvj-add-bg": tint("success.main", 16),
    "--cvj-del-bg": tint("error.main", 16),
    "--cvj-code": colour("primary.main"),
    "--cvj-shadow": theme.shadows[6],
    colorScheme: "inherit",
  };
};

/**
 * **A skill's recorded session, replayed** — a real run of the skill (masked:
 * `docs/sessions-review.md`) in a terminal by
 * [conversationjs](https://github.com/sdlctools/conversationjs). Loaded with
 * its page (this module and the log are chunks of their own), inside the
 * page's `Suspense`. The window stays left to right, as a terminal is; 18
 * rows that scroll like a terminal's (`scrollback`: scrolled up, it stays
 * where the reader put it, so a session can be read back while it plays),
 * twice as fast as recorded, played once: it stays on its last screen, and the
 * restart button plays it again; paused and settled under reduced motion (the
 * player's own).
 */
const SkillSession = ({ session, title }: { session: string; title: string }) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const log = use(loadSession(session));
  return (
    <Box
      dir="ltr"
      data-testid="skill-session"
      sx={{
        minWidth: 0,
        "& .cvj-terminal": {
          ...terminalColours(theme),
          "--cvj-font": theme.typography.fontFamilyMonospace ?? "monospace",
          "--cvj-font-size": { xs: "12px", sm: "13px" },
          "--cvj-radius": "12px",
        },
      }}
    >
      <TranscriptPlayer
        source={log}
        title={title}
        rows={18}
        speed={2}
        scrollback
        showRestart
        label={t("marketplace.skill.session")}
        labels={{ play: t("marketplace.skill.play"), pause: t("marketplace.skill.pause"), restart: t("marketplace.skill.restart") }}
      />
    </Box>
  );
};

export default SkillSession;
