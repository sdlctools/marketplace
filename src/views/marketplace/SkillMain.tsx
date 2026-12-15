import { lazy, Suspense, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import GitHubIcon from "@mui/icons-material/GitHub";
import TerminalRoundedIcon from "@mui/icons-material/TerminalRounded";
import { Link as RouterLink, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import { SegmentedToggle } from "../../design-system/components/forms";
import { Breadcrumbs } from "../../design-system/components/navigation";
import { EmptyState, MissState } from "../../design-system/components/states";
import { MarkdownText } from "../../design-system/patterns/content";
import { addMarketplaceCommand, installCommand, marketplace, pluginByName, pluginPath, repoUrl, skillOf, skillTagline } from "../../data/marketplace";
import { downloadTextFile } from "../../lib/download";
import { repoUrlTransform } from "../../lib/repoLinks";
import { useOwnPageHeading, usePageTitle } from "../main/pageTitle";
import { CopyBox, SectionHeading, Steps } from "./parts";
import { useCopy } from "./useCopy";

/* The recorded session's player, on demand: conversationjs stays out of the entry chunk. */
const SkillSession = lazy(() => import("./SkillSession"));

/** A `SKILL.md` without its frontmatter: what the Markdown view draws. */
const bodyOf = (markdown: string): string => markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");

/**
 * **A skill's page** (`/plugins/:plugin/skills/:skill`), after the skills
 * marketplace's: the hero (its name, its line, the command that installs its
 * plugin, and its recorded session replayed in a terminal — or a quiet empty
 * state when it has none), what it does (its own description, then the
 * site's three features when `content/` has them), the `SKILL.md` itself
 * (text or Markdown, Copy, Download, shown whole on request), and how to use
 * it: add the marketplace, install the plugin, then `/<plugin>:<skill>`.
 */
const SkillMain = () => {
  const { t } = useTranslation();
  useOwnPageHeading();
  const copy = useCopy();
  const { plugin: pluginName = "", skill: skillName = "" } = useParams();
  const plugin = pluginByName(pluginName);
  const skill = skillOf(plugin, skillName);
  usePageTitle(skill?.name);
  const [expanded, setExpanded] = useState(false);
  const [view, setView] = useState<"text" | "markdown">("text");

  if (plugin === undefined || skill === undefined) {
    return (
      <Box data-testid="skill-not-found">
        <Typography component="h1" variant="h1" sx={{ fontWeight: 800, mb: 2 }}>
          {t("marketplace.skill.notFound")}
        </Typography>
        <MissState
          backLabel={plugin === undefined ? t("marketplace.allPlugins") : t("marketplace.skill.backTo", { plugin: plugin.name })}
          backLink={{ component: RouterLink, to: plugin === undefined ? "/plugins" : pluginPath(plugin) }}
          testId="skill-miss"
        >
          {t("marketplace.skill.notFoundText")}
        </MissState>
      </Box>
    );
  }

  const install = installCommand(plugin);
  const sections = [
    { href: "#skill-features", label: t("marketplace.skill.whatItDoes") },
    { href: "#skill-file", label: t("marketplace.skill.theSkill") },
    { href: "#skill-use", label: t("marketplace.skill.howToUse") },
  ];

  return (
    <Box data-testid={`skill-${plugin.name}-${skill.name}`} sx={{ maxWidth: 1180, mx: "auto", pb: 2 }}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2, mb: 1 }}>
        <Breadcrumbs
          ariaLabel={t("marketplace.trail")}
          crumbs={[
            { id: "plugins", label: t("pages.plugins"), link: { component: RouterLink, to: "/plugins" } },
            { id: "plugin", label: <span dir="ltr">{plugin.name}</span>, link: { component: RouterLink, to: pluginPath(plugin) } },
          ]}
          current={<span dir="ltr">{skill.name}</span>}
          testId="skill-trail"
        />
        <Box component="nav" aria-label={t("marketplace.skill.onThisPage")}>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexWrap: "wrap", columnGap: 3, rowGap: 1 }}>
            {sections.map((item) => (
              <li key={item.href}>
                <Link href={item.href} underline="hover" color="text.secondary" sx={{ fontWeight: 500 }}>
                  {item.label}
                </Link>
              </li>
            ))}
          </Box>
        </Box>
      </Stack>

      {/* The hero: the words on one side, the conversation in its terminal on the other. */}
      <Box
        component="section"
        aria-labelledby="skill-heading"
        sx={{ display: "grid", gap: { xs: 4, md: 6 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 5fr) minmax(0, 6fr)" }, alignItems: "center", py: { xs: 3, md: 5 } }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="primary.main" sx={{ fontWeight: 700, letterSpacing: "0.08em" }}>
            {t("marketplace.skill.eyebrow", { plugin: plugin.name })}
          </Typography>
          <Typography id="skill-heading" component="h1" variant="h1" sx={{ fontWeight: 800, lineHeight: 1.08, mt: 1 }} dir="ltr">
            {skill.name}
          </Typography>
          <Box component="code" dir="ltr" sx={{ display: "block", mt: 1, fontFamily: "monospace", color: "primary.main", fontSize: "1.05rem", textAlign: "start" }}>
            {skill.invocation}
            {skill.argumentHint !== undefined && ` ${skill.argumentHint}`}
          </Box>
          <Typography variant="h6" color="text.secondary" sx={{ mt: 2, fontWeight: 400, lineHeight: 1.55 }} dir="auto">
            <span dir="auto">{skillTagline(skill)}</span>
          </Typography>
          <Box sx={{ mt: 3 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
              {t("marketplace.skill.quickInstall", { plugin: plugin.name })}
            </Typography>
            <CopyBox text={install} />
          </Box>
          <Stack direction="row" sx={{ mt: 2.5, gap: 1, flexWrap: "wrap" }}>
            <Button variant="contained" href="#skill-use">
              {t("marketplace.skill.howToUse")}
            </Button>
            <Button href={repoUrl(skill.path)} target="_blank" rel="noreferrer" startIcon={<GitHubIcon />} data-testid="skill-source">
              {t("marketplace.source")}
            </Button>
          </Stack>
        </Box>
        {skill.session === undefined ? (
          <Paper variant="outlined" data-testid="skill-no-session" sx={{ borderRadius: 3, bgcolor: "background.sunken" }}>
            <EmptyState icon={<TerminalRoundedIcon />} testId="skill-no-session-state">
              {t("marketplace.skill.noSession")}
            </EmptyState>
          </Paper>
        ) : (
          <Suspense fallback={<Box aria-hidden sx={{ minHeight: 360 }} />}>
            <SkillSession key={skill.session} session={skill.session} title={`${skill.invocation} — claude`} />
          </Suspense>
        )}
      </Box>

      {/* What it does: its own description, then the site's three features. */}
      <Box component="section" id="skill-features" aria-labelledby="skill-features-heading" data-testid="skill-features" sx={{ py: { xs: 3, md: 5 } }}>
        <SectionHeading id="skill-features-heading">{t("marketplace.skill.whatItDoes")}</SectionHeading>
        {skill.description !== "" && (
          <Typography color="text.secondary" sx={{ maxWidth: 860, mb: 3 }} data-testid="skill-description" dir="auto">
            <span dir="auto">{skill.description}</span>
          </Typography>
        )}
        {skill.words !== undefined && (
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" } }}>
            {skill.words.features.map((feature, index) => (
              <Paper component="li" key={feature.title} variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                <Typography component="span" color="primary.main" sx={{ fontWeight: 800, fontFamily: "monospace" }}>
                  {`0${index + 1}`}
                </Typography>
                <Typography component="h3" variant="h6" sx={{ fontWeight: 700, mt: 1, mb: 0.75 }} dir="auto">
                  <span dir="auto">{feature.title}</span>
                </Typography>
                <Typography variant="body2" color="text.secondary" dir="auto">
                  <span dir="auto">{feature.text}</span>
                </Typography>
              </Paper>
            ))}
          </Box>
        )}
      </Box>

      {/* The skill: its SKILL.md in a window, Copy and Download, shown whole on request. */}
      <Box component="section" id="skill-file" aria-labelledby="skill-file-heading" data-testid="skill-md" sx={{ py: { xs: 3, md: 5 } }}>
        <SectionHeading id="skill-file-heading">{t("marketplace.skill.theSkill")}</SectionHeading>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {t("marketplace.skill.skillIntro")}
        </Typography>
        <Paper variant="outlined" sx={{ borderRadius: 3, overflow: "hidden" }}>
          <Stack direction="row" sx={{ alignItems: "center", gap: 1.5, flexWrap: "wrap", px: 2, py: 1, bgcolor: "background.sunken", borderBottom: "1px solid", borderColor: "divider" }}>
            <Typography variant="body2" sx={{ fontFamily: "monospace", flexGrow: 1, minWidth: 0, overflowWrap: "anywhere" }} dir="ltr">
              {skill.path}
            </Typography>
            <SegmentedToggle<"text" | "markdown">
              options={[
                { value: "text", label: t("marketplace.skill.viewText") },
                { value: "markdown", label: t("marketplace.skill.viewMarkdown") },
              ]}
              value={view}
              onChange={setView}
              ariaLabel={t("marketplace.skill.viewLabel")}
              size="small"
              testId="skill-md-view"
            />
            <Button size="small" onClick={() => void copy(skill.skillMd)}>
              {t("marketplace.copy")}
            </Button>
            <Button size="small" onClick={() => downloadTextFile("SKILL.md", skill.skillMd)}>
              {t("marketplace.skill.download")}
            </Button>
          </Stack>
          {view === "text" ? (
            <Box
              dir="ltr"
              tabIndex={0}
              role="region"
              aria-label="SKILL.md"
              data-testid="skill-md-text"
              sx={{ py: 1.5, overflowY: "auto", overflowX: "hidden", maxHeight: expanded ? 720 : 380, fontFamily: "monospace", fontSize: "0.8rem", lineHeight: 1.65 }}
            >
              {skill.skillMd.split("\n").map((line, index, lines) => (
                <Box key={index} sx={{ display: "flex", gap: 2, px: 2 }}>
                  <Box
                    component="span"
                    aria-hidden
                    data-testid={`skill-md-line-number-${index + 1}`}
                    sx={{ width: `${Math.max(3, String(lines.length).length)}ch`, flexShrink: 0, textAlign: "right", color: "text.disabled", userSelect: "none" }}
                  >
                    {index + 1}
                  </Box>
                  <Box component="code" data-testid="skill-md-line" sx={{ flex: 1, minWidth: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                    {line === "" ? " " : line}
                  </Box>
                </Box>
              ))}
            </Box>
          ) : (
            <Box
              data-testid="skill-md-markdown"
              tabIndex={0}
              role="region"
              aria-label="SKILL.md"
              sx={{ p: { xs: 2, sm: 3 }, overflowY: "auto", overflowX: "hidden", maxHeight: expanded ? 720 : 380 }}
            >
              <MarkdownText
                markdown={bodyOf(skill.skillMd)}
                headingOffset={2}
                urlTransform={repoUrlTransform({ repo: marketplace.repo, ref: marketplace.ref, file: skill.path })}
                newTabLabel={t("marketplace.newTab")}
                codeLabel={t("marketplace.code")}
                tableLabel={t("marketplace.table")}
                testId="skill-md-rendered"
              />
            </Box>
          )}
          <Box sx={{ p: 1.5, borderTop: "1px solid", borderColor: "divider", textAlign: "center" }}>
            <Button onClick={() => setExpanded((value) => !value)} data-testid="skill-md-expand" aria-expanded={expanded}>
              {expanded ? t("marketplace.skill.showLess") : t("marketplace.skill.showWhole")}
            </Button>
          </Box>
        </Paper>
      </Box>

      {/* How to use it: the marketplace, the plugin, then the skill's own command — and a prompt to try. */}
      <Box component="section" id="skill-use" aria-labelledby="skill-use-heading" data-testid="skill-use" sx={{ py: { xs: 3, md: 5 } }}>
        <SectionHeading id="skill-use-heading">{t("marketplace.skill.howToUse")}</SectionHeading>
        <Steps
          steps={[
            { title: t("marketplace.addMarketplace"), body: <CopyBox text={addMarketplaceCommand} /> },
            { title: t("marketplace.installPlugin"), body: <CopyBox text={install} /> },
            {
              title: t("marketplace.skill.invoke"),
              body: (
                <>
                  <CopyBox text={skill.invocation} testId="skill-invocation" />
                  <Typography color="text.secondary" sx={{ mt: 1 }}>
                    {skill.modelInvocable ? t("marketplace.skill.modelInvocable") : t("marketplace.skill.userOnly")}
                  </Typography>
                </>
              ),
            },
          ]}
        />
        {skill.words !== undefined && (
          <Box sx={{ mt: 4 }}>
            <Typography component="h3" variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
              {t("marketplace.skill.tryIt")}
            </Typography>
            <Paper variant="outlined" sx={{ display: "flex", gap: 1.5, p: 2, borderRadius: 2, bgcolor: "background.sunken", maxWidth: 760 }}>
              <Box component="span" aria-hidden sx={{ color: "primary.main", fontWeight: 800 }}>
                ❯
              </Box>
              <Typography sx={{ fontFamily: "monospace", fontSize: "0.9rem" }} data-testid="skill-try" dir="auto">
                <span dir="auto">{skill.words.tryPrompt}</span>
              </Typography>
            </Paper>
          </Box>
        )}
        <Stack direction="row" sx={{ mt: 4, gap: 1, flexWrap: "wrap" }}>
          <Chip
            component={RouterLink}
            to={pluginPath(plugin)}
            clickable
            variant="outlined"
            label={t("marketplace.skill.moreOf", { plugin: plugin.name })}
          />
        </Stack>
      </Box>
    </Box>
  );
};

export default SkillMain;
