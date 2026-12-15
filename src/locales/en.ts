/**
 * UI chrome — the app shell's brand, navigation labels, page names, the
 * screens' words and the accessible names of controls. `he.ts` is typed
 * against this object, so a key added here and forgotten there is a compile
 * error. The marketplace's own words (its plugins' and skills' names,
 * descriptions, taglines) are data, shown as written in every language.
 */
const en = {
  app: {
    brandText: "sdlctools",
    /** The site's description — every page's `<meta name="description">` with none of its own (`views/main/DocumentHead.tsx`). */
    description: "The sdlctools marketplace of Claude Code plugins: jira-sdlc and stack, their skills, and how to install them.",
    /** The words of the site's share image (`src/assets/share/default.png`), for a link preview. */
    shareImageAlt: "The app's mark: a blue tile with a grid of nine white squares.",
  },
  nav: {
    ariaLabel: "Main navigation",
    toggleColorMode: "Toggle light and dark mode",
    switchLanguage: "Switch language",
    /**
     * The language switch's question while a screen holds unsaved work: the
     * language is in the address, so switching makes the router anew and the
     * screen remounts.
     */
    switchLanguageConfirm: {
      title: "Switch language?",
      message: "Switching language reloads the screen — unsaved changes will be lost.",
      confirm: "Switch",
      cancel: "Stay",
    },
    /** A folder that is a page of its own (the plugins, each plugin): its chevron, beside its name. */
    openFolder: "Open {{name}}",
    closeFolder: "Close {{name}}",
    /** Beside a screen listed only in development. */
    draft: "Draft",
    marketplace: "Marketplace",
    plugins: "Plugins",
    /** A plugin's folder: its own name is shown; this names the kind. */
    plugin: "Plugin",
    /** A skill's row: its own name is shown; this names the kind. */
    skill: "Skill",
    folders: {
      development: "Development",
    },
    designSystem: "Design system",
    themeEditor: "Theme editor",
    settingsAppearance: "Appearance",
  },
  shell: {
    skipToMain: "Skip to main content",
    openNav: "Open navigation",
    collapseNav: "Collapse navigation",
    settings: "Settings",
    expandNav: "Expand navigation",
  },
  /** Each language's name in this catalog's language — the language switch's list. */
  language: {
    en: "English",
    he: "Hebrew",
  },
  /** Every screen's name — its route's `handle.title`: the page title, the `main` landmark's name and its `h1`. */
  pages: {
    marketplace: "Marketplace",
    plugins: "Plugins",
    plugin: "Plugin",
    skill: "Skill",
    designSystem: "Design system",
    themeEditor: "Theme editor",
    settings: "Settings",
    notFound: "Page not found",
  },
  notFound: {
    message: "There is no page at this address.",
    home: "Go to the marketplace",
  },
  marketplace: {
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Could not copy — select the text and copy it by hand.",
    docs: "Documentation",
    source: "Source on GitHub",
    install: "Install",
    /** The marketplace's version: the release it is read from. */
    release: "Release {{ref}}",
    noVersion: "no version",
    skillCount_one: "{{count}} skill",
    skillCount_other: "{{count}} skills",
    hasSession: "A recorded session",
    allPlugins: "All plugins",
    trail: "Where you are",
    addMarketplace: "Add the marketplace to Claude Code",
    installPlugin: "Install a plugin from it",
    runSkill: "Run its skills",
    // MarkdownText's words, for a README and a SKILL.md.
    newTab: "(opens in a new tab)",
    code: "Code",
    table: "Table",
    diagram: "Diagram",
    diagramSource: "The diagram's source",
    diagramError: "This diagram could not be drawn; its source is shown instead.",
    taskDone: "done",
    taskOpen: "not done",
    home: {
      eyebrow: "A Claude Code plugin marketplace",
      by: "By {{owner}}",
      browse: "Browse the plugins",
      add: "Add it to Claude Code",
      addIntro: "In Claude Code, add the marketplace once, then install the plugins you want from it.",
      runIntro: "Then start a skill by its command, as",
      plugins_one: "The plugin",
      plugins_other: "The {{count}} plugins",
      allPlugins: "All plugins, with search",
      docsIntro: "Guides, the concepts, and every skill's reference are on the documentation site:",
    },
    plugins: {
      intro: "Every plugin in the marketplace. Search them, or filter by category and keyword — the address keeps the filter, so you can share it.",
      filters: "Filters",
      clear: "Clear filters",
      category: "Category",
      keywords: "Keywords",
      search: "Search plugins",
      searchClear: "Clear the search",
      results_one: "{{count}} plugin",
      results_other: "{{count}} plugins",
      empty: "No plugin matches that.",
    },
    plugin: {
      eyebrow: "A Claude Code plugin",
      /** Beside the version, when the marketplace's listing gives another. */
      listedAs: "(the marketplace lists {{version}})",
      license: "License: {{license}}",
      skills_one: "Its skill",
      skills_other: "Its {{count}} skills",
      noSkills: "This plugin has no skills.",
      runIntro: "Each skill starts with its own command (its page, below, says what it does):",
      readme: "README",
      notFound: "No such plugin",
      notFoundText: "There is no plugin at this address in the marketplace.",
    },
    skill: {
      eyebrow: "A skill of the {{plugin}} plugin",
      onThisPage: "On this page",
      quickInstall: "Install {{plugin}}, which ships it",
      whatItDoes: "What it does",
      theSkill: "The skill itself",
      skillIntro: "Everything Claude reads when it uses it: one file, as the plugin ships it.",
      viewText: "Text",
      viewMarkdown: "Markdown",
      viewLabel: "How the skill is shown",
      download: "Download SKILL.md",
      showWhole: "Show more of the file",
      showLess: "Show less",
      howToUse: "How to use it",
      invoke: "Start it in Claude Code",
      userOnly: "Claude doesn't start this skill on its own: you type its command.",
      modelInvocable: "Type its command, or ask for what it does: Claude may also start it on its own.",
      tryIt: "Try it",
      moreOf: "The other skills of {{plugin}}",
      session: "The skill at work: a recorded session",
      noSession: "No recorded session of this skill yet.",
      play: "Play",
      pause: "Pause",
      restart: "Restart",
      backTo: "Back to {{plugin}}",
      notFound: "No such skill",
      notFoundText: "There is no skill at this address in the marketplace.",
    },
  },
  settings: {
    appearance: {
      intro: "Choose how the site looks. A theme restyles every screen at once and is remembered on this device.",
      theme: "Theme",
      /** Each registered theme's name — its `labelKey` (`design-system/themes/`). */
      themes: {
        default: "Default",
        "high-contrast": "High contrast",
        console: "Console",
      },
      modeNote: "Every theme has a light and a dark version; the switch in the header moves between them.",
      colorMode: "Color mode",
      light: "Light",
      dark: "Dark",
      system: "System",
      language: "Language",
    },
  },
};

export default en;
