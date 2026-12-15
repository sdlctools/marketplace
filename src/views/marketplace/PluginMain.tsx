import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import GitHubIcon from "@mui/icons-material/GitHub";
import { Link as RouterLink, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "../../design-system/components/navigation";
import { MissState } from "../../design-system/components/states";
import { MarkdownText } from "../../design-system/patterns/content";
import { addMarketplaceCommand, installCommand, marketplace, pluginByName, pluginTagline, pluginVersion, repoUrl } from "../../data/marketplace";
import { repoUrlTransform } from "../../lib/repoLinks";
import { useOwnPageHeading, usePageTitle } from "../main/pageTitle";
import { CardList, CopyBox, SectionHeading, SkillCard, Steps } from "./parts";

/**
 * **A plugin's page** (`/plugins/:plugin`): what it is (its manifests'
 * words, version, category and keywords, as written), how to install it,
 * its skills as cards, and its README drawn here — its relative links and
 * images pointing at the repository on GitHub, at the pinned ref.
 */
const PluginMain = () => {
  const { t } = useTranslation();
  useOwnPageHeading();
  const { plugin: name = "" } = useParams();
  const plugin = pluginByName(name);
  usePageTitle(plugin?.name);

  if (plugin === undefined) {
    return (
      <Box data-testid="plugin-not-found">
        <Typography component="h1" variant="h1" sx={{ fontWeight: 800, mb: 2 }}>
          {t("marketplace.plugin.notFound")}
        </Typography>
        <MissState backLabel={t("marketplace.allPlugins")} backLink={{ component: RouterLink, to: "/plugins" }} testId="plugin-miss">
          {t("marketplace.plugin.notFoundText")}
        </MissState>
      </Box>
    );
  }

  const version = pluginVersion(plugin);
  const listedOther = plugin.listing.version !== undefined && version !== undefined && plugin.listing.version !== version;
  const description = plugin.manifest.description ?? plugin.listing.description;

  return (
    <Box data-testid={`plugin-${plugin.name}`} sx={{ maxWidth: 1180, mx: "auto", pb: 2 }}>
      <Breadcrumbs
        ariaLabel={t("marketplace.trail")}
        crumbs={[
          { id: "marketplace", label: marketplace.name, link: { component: RouterLink, to: "/" } },
          { id: "plugins", label: t("pages.plugins"), link: { component: RouterLink, to: "/plugins" } },
        ]}
        current={<span dir="ltr">{plugin.name}</span>}
        testId="plugin-trail"
      />

      <Box component="section" aria-labelledby="plugin-heading" sx={{ py: { xs: 2, md: 4 } }}>
        <Typography variant="overline" color="primary.main" sx={{ fontWeight: 700, letterSpacing: "0.08em" }}>
          {t("marketplace.plugin.eyebrow")}
        </Typography>
        <Stack direction="row" sx={{ alignItems: "baseline", gap: 2, flexWrap: "wrap", mt: 1 }}>
          <Typography id="plugin-heading" component="h1" variant="h1" sx={{ fontWeight: 800 }} dir="ltr">
            {plugin.name}
          </Typography>
          <Typography variant="h6" color="text.secondary" dir="ltr" data-testid="plugin-version">
            {version === undefined ? t("marketplace.noVersion") : `v${version}`}
            {listedOther && ` ${t("marketplace.plugin.listedAs", { version: plugin.listing.version })}`}
          </Typography>
        </Stack>
        <Typography variant="h6" sx={{ mt: 2, fontWeight: 500, lineHeight: 1.5, maxWidth: 860 }} dir="auto">
          <span dir="auto">{pluginTagline(plugin)}</span>
        </Typography>
        {description !== pluginTagline(plugin) && (
          <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 860 }} dir="auto">
            <span dir="auto">{description}</span>
          </Typography>
        )}
        <Stack direction="row" sx={{ mt: 2.5, gap: 0.75, flexWrap: "wrap", alignItems: "center" }}>
          {plugin.listing.category !== undefined && <Chip size="small" color="primary" label={plugin.listing.category} dir="ltr" />}
          {[...new Set([...plugin.listing.keywords, ...plugin.manifest.keywords])].map((keyword) => (
            <Chip key={keyword} size="small" variant="outlined" label={keyword} dir="ltr" />
          ))}
          {plugin.manifest.license !== undefined && (
            <Typography variant="body2" color="text.secondary" sx={{ marginInlineStart: 1 }}>
              {t("marketplace.plugin.license", { license: plugin.manifest.license })}
            </Typography>
          )}
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 3 }}>
          <Button variant="contained" href="#plugin-install">
            {t("marketplace.install")}
          </Button>
          <Button href={repoUrl(plugin.path)} target="_blank" rel="noreferrer" startIcon={<GitHubIcon />} data-testid="plugin-source">
            {t("marketplace.source")}
          </Button>
        </Stack>
      </Box>

      <Box component="section" id="plugin-install" aria-labelledby="plugin-install-heading" data-testid="plugin-install" sx={{ py: { xs: 3, md: 4 } }}>
        <SectionHeading id="plugin-install-heading">{t("marketplace.install")}</SectionHeading>
        <Steps
          steps={[
            { title: t("marketplace.addMarketplace"), body: <CopyBox text={addMarketplaceCommand} /> },
            { title: t("marketplace.installPlugin"), body: <CopyBox text={installCommand(plugin)} testId="plugin-install-command" /> },
            {
              title: t("marketplace.runSkill"),
              body: (
                <Typography color="text.secondary">
                  {plugin.skills.length === 0 ? (
                    t("marketplace.plugin.noSkills")
                  ) : (
                    <>
                      {t("marketplace.plugin.runIntro")}{" "}
                      <Box component="code" dir="ltr" sx={{ fontFamily: "monospace" }}>
                        {`/${plugin.name}:<skill>`}
                      </Box>
                    </>
                  )}
                </Typography>
              ),
            },
          ]}
        />
      </Box>

      <Box component="section" aria-labelledby="plugin-skills-heading" data-testid="plugin-skills" sx={{ py: { xs: 3, md: 4 } }}>
        <SectionHeading id="plugin-skills-heading">{t("marketplace.plugin.skills", { count: plugin.skills.length })}</SectionHeading>
        {plugin.skills.length === 0 ? (
          <Typography color="text.secondary">{t("marketplace.plugin.noSkills")}</Typography>
        ) : (
          <CardList label={t("marketplace.plugin.skills", { count: plugin.skills.length })} testId="plugin-skill-cards">
            {plugin.skills.map((skill) => (
              <SkillCard key={skill.name} skill={skill} />
            ))}
          </CardList>
        )}
      </Box>

      {plugin.readme !== undefined && (
        <Box component="section" aria-labelledby="plugin-readme-heading" data-testid="plugin-readme" sx={{ py: { xs: 3, md: 4 } }}>
          <Stack direction="row" sx={{ alignItems: "baseline", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
            <SectionHeading id="plugin-readme-heading">{t("marketplace.plugin.readme")}</SectionHeading>
            <Button href={repoUrl(plugin.readme.path)} target="_blank" rel="noreferrer" startIcon={<GitHubIcon />}>
              <span dir="ltr">{plugin.readme.path}</span>
            </Button>
          </Stack>
          <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 3, p: { xs: 2, md: 4 } }}>
            <MarkdownText
              markdown={plugin.readme.text}
              headingOffset={2}
              headingIds
              urlTransform={repoUrlTransform({ repo: marketplace.repo, ref: marketplace.ref, file: plugin.readme.path })}
              newTabLabel={t("marketplace.newTab")}
              codeLabel={t("marketplace.code")}
              tableLabel={t("marketplace.table")}
              diagramLabels={{ diagram: t("marketplace.diagram"), source: t("marketplace.diagramSource"), error: t("marketplace.diagramError") }}
              taskLabels={{ done: t("marketplace.taskDone"), open: t("marketplace.taskOpen") }}
              testId="plugin-readme-text"
            />
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default PluginMain;
