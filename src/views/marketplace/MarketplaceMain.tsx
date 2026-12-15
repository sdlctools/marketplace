import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import GitHubIcon from "@mui/icons-material/GitHub";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import { Link as RouterLink } from "react-router";
import { useTranslation } from "react-i18next";

import { addMarketplaceCommand, installCommand, marketplace, PLUGINS, releaseUrl, repoUrl } from "../../data/marketplace";
import { useOwnPageHeading } from "../main/pageTitle";
import { CardList, CopyBox, PluginCard, SectionHeading, Steps } from "./parts";

/**
 * **The marketplace** (`/`): what sdlctools is (its manifest's description),
 * its release, how to add it to Claude Code and install a plugin from it,
 * the plugins at a glance, and the way to the documentation.
 */
const MarketplaceMain = () => {
  const { t } = useTranslation();
  useOwnPageHeading();
  const [first] = PLUGINS;

  return (
    <Box data-testid="marketplace" sx={{ maxWidth: 1180, mx: "auto", pb: 2 }}>
      <Box component="section" aria-labelledby="marketplace-heading" sx={{ py: { xs: 2, md: 5 } }}>
        <Typography variant="overline" color="primary.main" sx={{ fontWeight: 700, letterSpacing: "0.08em" }}>
          {t("marketplace.home.eyebrow")}
        </Typography>
        <Typography id="marketplace-heading" component="h1" variant="h1" sx={{ fontWeight: 800, mt: 1 }} dir="ltr">
          {marketplace.name}
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ mt: 2, fontWeight: 400, lineHeight: 1.55, maxWidth: 820 }} dir="auto">
          <span dir="auto">{marketplace.description}</span>
        </Typography>
        <Stack direction="row" sx={{ mt: 2.5, gap: 1, flexWrap: "wrap", alignItems: "center" }}>
          <Chip
            component="a"
            href={releaseUrl}
            target="_blank"
            rel="noreferrer"
            clickable
            color="primary"
            label={t("marketplace.release", { ref: marketplace.ref })}
            data-testid="marketplace-release"
          />
          <Typography variant="body2" color="text.secondary">
            {t("marketplace.home.by", { owner: marketplace.owner })}
          </Typography>
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 3.5 }}>
          <Button variant="contained" size="large" component={RouterLink} to="/plugins">
            {t("marketplace.home.browse")}
          </Button>
          <Button size="large" variant="outlined" href={marketplace.docsUrl} target="_blank" rel="noreferrer" startIcon={<MenuBookRoundedIcon />}>
            {t("marketplace.docs")}
          </Button>
          <Button size="large" href={repoUrl()} target="_blank" rel="noreferrer" startIcon={<GitHubIcon />}>
            {t("marketplace.source")}
          </Button>
        </Stack>
      </Box>

      <Box component="section" aria-labelledby="marketplace-add-heading" data-testid="marketplace-add" sx={{ py: { xs: 3, md: 4 } }}>
        <SectionHeading id="marketplace-add-heading">{t("marketplace.home.add")}</SectionHeading>
        <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 760 }}>
          {t("marketplace.home.addIntro")}
        </Typography>
        <Steps
          steps={[
            { title: t("marketplace.addMarketplace"), body: <CopyBox text={addMarketplaceCommand} /> },
            {
              title: t("marketplace.installPlugin"),
              body: (
                <Stack spacing={1}>
                  {PLUGINS.map((plugin) => (
                    <CopyBox key={plugin.name} text={installCommand(plugin)} />
                  ))}
                </Stack>
              ),
            },
            ...(first === undefined || first.skills[0] === undefined
              ? []
              : [
                  {
                    title: t("marketplace.runSkill"),
                    body: (
                      <Typography color="text.secondary">
                        {t("marketplace.home.runIntro")}{" "}
                        <Box component="code" dir="ltr" sx={{ fontFamily: "monospace" }}>
                          {first.skills[0].invocation}
                        </Box>
                      </Typography>
                    ),
                  },
                ]),
          ]}
        />
      </Box>

      <Box component="section" aria-labelledby="marketplace-plugins-heading" data-testid="marketplace-plugins" sx={{ py: { xs: 3, md: 4 } }}>
        <SectionHeading id="marketplace-plugins-heading">{t("marketplace.home.plugins", { count: PLUGINS.length })}</SectionHeading>
        <CardList label={t("pages.plugins")} testId="marketplace-plugin-cards" columns={2}>
          {PLUGINS.map((plugin) => (
            <PluginCard key={plugin.name} plugin={plugin} headingLevel="h3" />
          ))}
        </CardList>
        <Button component={RouterLink} to="/plugins" sx={{ mt: 2 }}>
          {t("marketplace.home.allPlugins")}
        </Button>
      </Box>

      <Box component="section" aria-labelledby="marketplace-docs-heading" sx={{ py: { xs: 3, md: 4 } }}>
        <SectionHeading id="marketplace-docs-heading">{t("marketplace.docs")}</SectionHeading>
        <Typography color="text.secondary" sx={{ maxWidth: 760 }}>
          {t("marketplace.home.docsIntro")}{" "}
          <Link href={marketplace.docsUrl} target="_blank" rel="noreferrer" dir="ltr" data-testid="marketplace-docs-link">
            {marketplace.docsUrl.replace(/^https:\/\//, "")}
          </Link>
        </Typography>
      </Box>
    </Box>
  );
};

export default MarketplaceMain;
