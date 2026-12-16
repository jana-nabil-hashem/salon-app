// Color presets a salon can pick in the dashboard. Each one replaces the
// design tokens of shared/theme.css. Text colors pass WCAG AA on white.

export const THEME_IDS = [
  "rose",
  "emerald",
  "gold",
  "lavender",
  "ocean",
  "noir",
] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const DEFAULT_THEME: ThemeId = "rose";

const TOKENS = [
  "cream",
  "sand",
  "blush",
  "rose",
  "rose-dark",
  "rose-deep",
  "ink",
  "ink-soft",
] as const;
type Token = (typeof TOKENS)[number];

export interface Theme {
  readonly label: string;
  readonly colors: Readonly<Record<Token, string>>;
}

export const THEMES: Readonly<Record<ThemeId, Theme>> = {
  rose: {
    label: "Rose",
    colors: {
      cream: "#fbf7f2",
      sand: "#f1e6da",
      blush: "#f0d5d5",
      rose: "#b86b7e",
      "rose-dark": "#8f4a5c",
      "rose-deep": "#6f3645",
      ink: "#3b2f2f",
      "ink-soft": "#655555",
    },
  },
  emerald: {
    label: "Emerald",
    colors: {
      cream: "#f5f8f4",
      sand: "#e3ece2",
      blush: "#d3e6d8",
      rose: "#5f9c7a",
      "rose-dark": "#2f6b4f",
      "rose-deep": "#1f4d38",
      ink: "#22302a",
      "ink-soft": "#52605a",
    },
  },
  gold: {
    label: "Gold",
    colors: {
      cream: "#fbf8f1",
      sand: "#efe6d2",
      blush: "#f2e2bf",
      rose: "#c49a45",
      "rose-dark": "#86601c",
      "rose-deep": "#5f4415",
      ink: "#33291c",
      "ink-soft": "#645848",
    },
  },
  lavender: {
    label: "Lavender",
    colors: {
      cream: "#f8f6fb",
      sand: "#ebe5f2",
      blush: "#e2d6f0",
      rose: "#9b7cc0",
      "rose-dark": "#6b4c94",
      "rose-deep": "#4e3570",
      ink: "#2f2a3b",
      "ink-soft": "#5f5869",
    },
  },
  ocean: {
    label: "Ocean",
    colors: {
      cream: "#f4f8fa",
      sand: "#e0ebf0",
      blush: "#cfe3ec",
      rose: "#5a9bb8",
      "rose-dark": "#2a6a88",
      "rose-deep": "#1c4d64",
      ink: "#1f2d36",
      "ink-soft": "#50606a",
    },
  },
  noir: {
    label: "Noir",
    colors: {
      cream: "#f7f6f4",
      sand: "#e8e5e0",
      blush: "#ddd8d0",
      rose: "#8a8178",
      "rose-dark": "#3f3a35",
      "rose-deep": "#1f1c1a",
      ink: "#1f1c1a",
      "ink-soft": "#57514b",
    },
  },
};

/** The preset for a stored value; unknown or missing values get the default. */
export function themeFor(id: string | null | undefined): Theme {
  return THEMES[
    (THEME_IDS as readonly string[]).includes(id ?? "")
      ? (id as ThemeId)
      : DEFAULT_THEME
  ];
}

/** CSS custom properties that apply a preset, e.g. { "--color-ink": "#…" }. */
export function themeVariables(
  id: string | null | undefined,
): Record<string, string> {
  const { colors } = themeFor(id);
  return Object.fromEntries(
    TOKENS.map((token) => [`--color-${token}`, colors[token]]),
  );
}
