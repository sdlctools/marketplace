import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import ExtensionRoundedIcon from "@mui/icons-material/ExtensionRounded";
import PlayCircleOutlineRoundedIcon from "@mui/icons-material/PlayCircleOutlineRounded";
import TerminalRoundedIcon from "@mui/icons-material/TerminalRounded";
import { Link as RouterLink } from "react-router";
import { useTranslation } from "react-i18next";

import { pluginPath, pluginTagline, pluginVersion, skillPath, skillTagline, type MarketplacePlugin, type MarketplaceSkill } from "../../data/marketplace";
import { useCopy } from "./useCopy";

/*
  The pieces the marketplace's screens share: a command to copy, a section's
  heading, a numbered step, and the plugin and skill cards.
*/

/** A command in a sunken box, left to right, with its copy button. */
export const CopyBox = ({ text, testId }: { text: string; testId?: string }) => {
  const copy = useCopy();
  const { t } = useTranslation();
  return (
    <Paper variant="outlined" data-testid={testId} sx={{ display: "flex", alignItems: "center", gap: 1, p: 1, ps: 2, borderRadius: 2, bgcolor: "background.sunken" }}>
      <Box component="code" dir="ltr" sx={{ flexGrow: 1, minWidth: 0, overflowX: "auto", fontFamily: "monospace", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
        {text}
      </Box>
      <Button size="small" startIcon={<ContentCopyRoundedIcon />} onClick={() => void copy(text)} aria-label={`${t("marketplace.copy")}: ${text}`}>
        {t("marketplace.copy")}
      </Button>
    </Paper>
  );
};

/** A section's `h2`, named by `id` for its `aria-labelledby`. */
export const SectionHeading = ({ id, children }: { id: string; children: ReactNode }) => (
  <Typography id={id} component="h2" variant="h2" sx={{ mb: 2.5 }}>
    {children}
  </Typography>
);

/** Numbered steps, each a title over what it holds. */
export const Steps = ({ steps, testId }: { steps: readonly { title: ReactNode; body: ReactNode }[]; testId?: string }) => (
  <Stack component="ol" spacing={3} data-testid={testId} sx={{ listStyle: "none", m: 0, p: 0, maxWidth: 760 }}>
    {steps.map((step, index) => (
      <Box component="li" key={index}>
        <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
          {`${index + 1}. `}
          {step.title}
        </Typography>
        {step.body}
      </Box>
    ))}
  </Stack>
);

/** A card's frame: outlined, raised on hover, its one link stretched over it. */
const cardSx = {
  position: "relative",
  p: 2.5,
  display: "flex",
  flexDirection: "column",
  gap: 1.5,
  borderRadius: 3,
  height: "100%",
  "&:hover": { borderColor: "primary.main", boxShadow: 2 },
  "&:focus-within": { borderColor: "primary.main" },
} as const;

const stretched = { "&::after": { content: '""', position: "absolute", inset: 0, borderRadius: "inherit" } } as const;

/** The icon tile at a card's start. */
const Tile = ({ children }: { children: ReactNode }) => (
  <Box
    aria-hidden
    sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 2, border: "1px solid", borderColor: "divider", bgcolor: "background.sunken", display: "grid", placeItems: "center", color: "primary.main" }}
  >
    {children}
  </Box>
);

/** A plugin as a card: its name (the link), version, words, category and keywords, and how many skills. */
export const PluginCard = ({ plugin, headingLevel = "h2" }: { plugin: MarketplacePlugin; headingLevel?: "h2" | "h3" }) => {
  const { t } = useTranslation();
  const version = pluginVersion(plugin);
  return (
    <Paper component="article" aria-label={plugin.name} variant="outlined" data-testid={`plugin-card-${plugin.name}`} sx={cardSx}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
        <Tile>
          <ExtensionRoundedIcon />
        </Tile>
        <Box sx={{ minWidth: 0 }}>
          <Typography component={headingLevel} variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
            <Link component={RouterLink} to={pluginPath(plugin)} underline="hover" color="text.primary" sx={stretched}>
              <span dir="ltr">{plugin.name}</span>
            </Link>
          </Typography>
          <Typography variant="body2" color="text.secondary" dir="ltr" sx={{ textAlign: "start" }}>
            {version === undefined ? t("marketplace.noVersion") : `v${version}`}
            {" · "}
            {t("marketplace.skillCount", { count: plugin.skills.length })}
          </Typography>
        </Box>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }} dir="auto">
        <span dir="auto">{pluginTagline(plugin)}</span>
      </Typography>
      <Stack direction="row" sx={{ gap: 0.75, flexWrap: "wrap" }}>
        {plugin.listing.category !== undefined && <Chip size="small" color="primary" variant="outlined" label={plugin.listing.category} dir="ltr" />}
        {plugin.listing.keywords.map((keyword) => (
          <Chip key={keyword} size="small" variant="outlined" label={keyword} dir="ltr" />
        ))}
      </Stack>
    </Paper>
  );
};

/** A skill as a card: its name (the link), the command that starts it, its words, and whether a session is recorded. */
export const SkillCard = ({ skill, headingLevel = "h3" }: { skill: MarketplaceSkill; headingLevel?: "h2" | "h3" }) => {
  const { t } = useTranslation();
  return (
    <Paper component="article" aria-label={skill.name} variant="outlined" data-testid={`skill-card-${skill.plugin}-${skill.name}`} sx={cardSx}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
        <Tile>
          <TerminalRoundedIcon />
        </Tile>
        <Box sx={{ minWidth: 0 }}>
          <Typography component={headingLevel} variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
            <Link component={RouterLink} to={skillPath(skill)} underline="hover" color="text.primary" sx={stretched}>
              <span dir="ltr">{skill.name}</span>
            </Link>
          </Typography>
          <Box component="code" dir="ltr" sx={{ display: "block", fontFamily: "monospace", fontSize: "0.8rem", color: "text.secondary", textAlign: "start" }}>
            {skill.invocation}
          </Box>
        </Box>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ flex: 1, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }} dir="auto">
        <span dir="auto">{skillTagline(skill)}</span>
      </Typography>
      {skill.session !== undefined && (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", color: "text.secondary" }}>
          <PlayCircleOutlineRoundedIcon fontSize="small" aria-hidden />
          <Typography variant="caption">{t("marketplace.hasSession")}</Typography>
        </Stack>
      )}
    </Paper>
  );
};

/** Cards in a responsive grid, each a list item. */
export const CardList = ({ label, children, testId, columns = 3 }: { label: string; children: ReactNode[]; testId: string; columns?: 2 | 3 }) => (
  <Box
    role="list"
    aria-label={label}
    data-testid={testId}
    sx={{
      display: "grid",
      gap: 2,
      gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", ...(columns === 3 && { lg: "repeat(3, minmax(0, 1fr))" }) },
    }}
  >
    {children.map((child, index) => (
      <Box key={index} role="listitem" sx={{ minWidth: 0 }}>
        {child}
      </Box>
    ))}
  </Box>
);
