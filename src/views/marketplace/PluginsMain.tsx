import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import SearchOffRoundedIcon from "@mui/icons-material/SearchOffRounded";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";

import { CheckboxField, SearchField } from "../../design-system/components/forms";
import { EmptyState } from "../../design-system/components/states";
import { filterPlugins, PLUGIN_CATEGORIES, PLUGIN_KEYWORDS, PLUGINS, type PluginFilter } from "../../data/marketplace";
import ScreenHeader from "../shared/ScreenHeader";
import { CardList, PluginCard } from "./parts";

/** The filter the address holds (`?q=…&category=…&keyword=…`); a category or keyword the marketplace doesn't have is dropped. */
const filterOf = (params: URLSearchParams): PluginFilter => ({
  query: params.get("q") ?? "",
  categories: params.getAll("category").filter((category) => PLUGIN_CATEGORIES.includes(category)),
  keywords: params.getAll("keyword").filter((keyword) => PLUGIN_KEYWORDS.includes(keyword)),
});

const paramsOf = (filter: PluginFilter): URLSearchParams => {
  const params = new URLSearchParams();
  if (filter.query !== "") params.set("q", filter.query);
  filter.categories.forEach((category) => params.append("category", category));
  filter.keywords.forEach((keyword) => params.append("keyword", keyword));
  return params;
};

const toggled = (list: readonly string[], value: string, on: boolean): string[] => (on ? [...list, value] : list.filter((item) => item !== value));

/** A group of filters under its own heading: a `fieldset`, its `legend` the name. */
const FilterGroup = ({ legend, children }: { legend: string; children: ReactNode }) => (
  <Box component="fieldset" sx={{ border: 0, m: 0, p: 0, minWidth: 0 }}>
    <Typography component="legend" variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5, p: 0 }}>
      {legend}
    </Typography>
    <Stack>{children}</Stack>
  </Box>
);

/**
 * **The plugins** (`/plugins`): a card per plugin, with a search and filters
 * by category and keyword. **The filter is the address** (`useSearchParams`,
 * replacing the entry as it changes), so a filtered list is a link.
 */
const PluginsMain = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const filter = filterOf(params);
  const found = filterPlugins(PLUGINS, filter);
  const set = (change: Partial<PluginFilter>) => setParams(paramsOf({ ...filter, ...change }), { replace: true });
  const filtered = paramsOf(filter).size > 0;

  return (
    <Box data-testid="plugins">
      <ScreenHeader title={t("pages.plugins")} subtitle={t("marketplace.plugins.intro")} />
      <Box sx={{ display: "grid", gap: { xs: 3, md: 4 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "220px minmax(0, 1fr)" } }}>
        <Box component="aside" aria-labelledby="plugins-filters-heading" data-testid="plugins-filters">
          <Stack spacing={3}>
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Typography id="plugins-filters-heading" component="h2" variant="h6" sx={{ fontWeight: 700 }}>
                {t("marketplace.plugins.filters")}
              </Typography>
              {filtered && (
                <Button size="small" onClick={() => setParams(new URLSearchParams(), { replace: true })} data-testid="plugins-clear">
                  {t("marketplace.plugins.clear")}
                </Button>
              )}
            </Stack>
            <FilterGroup legend={t("marketplace.plugins.category")}>
              {PLUGIN_CATEGORIES.map((category) => (
                <CheckboxField
                  key={category}
                  size="small"
                  label={<span dir="ltr">{category}</span>}
                  checked={filter.categories.includes(category)}
                  onChange={(on) => set({ categories: toggled(filter.categories, category, on) })}
                  testId={`plugins-filter-category-${category}`}
                />
              ))}
            </FilterGroup>
            <FilterGroup legend={t("marketplace.plugins.keywords")}>
              {PLUGIN_KEYWORDS.map((keyword) => (
                <CheckboxField
                  key={keyword}
                  size="small"
                  label={<span dir="ltr">{keyword}</span>}
                  checked={filter.keywords.includes(keyword)}
                  onChange={(on) => set({ keywords: toggled(filter.keywords, keyword, on) })}
                  testId={`plugins-filter-keyword-${keyword}`}
                />
              ))}
            </FilterGroup>
          </Stack>
        </Box>
        <Box>
          <Box sx={{ mb: 2 }}>
            <SearchField
              label={t("marketplace.plugins.search")}
              value={filter.query}
              onChange={(query) => set({ query })}
              clearLabel={t("marketplace.plugins.searchClear")}
              fullWidth
              testId="plugins-search"
            />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }} aria-live="polite">
            {t("marketplace.plugins.results", { count: found.length })}
          </Typography>
          {found.length === 0 ? (
            <EmptyState icon={<SearchOffRoundedIcon />} testId="plugins-empty">
              {t("marketplace.plugins.empty")}
            </EmptyState>
          ) : (
            <CardList label={t("pages.plugins")} testId="plugins-grid" columns={2}>
              {found.map((plugin) => (
                <PluginCard key={plugin.name} plugin={plugin} />
              ))}
            </CardList>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default PluginsMain;
