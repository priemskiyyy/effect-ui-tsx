// The landing page's design tokens, for native views: its oklch colors converted to sRGB hex (with
// alpha where the page uses it), its radii in points, and the system fonts it names. Light and dark
// are the page's two `light-dark()` sides.

export type Scheme = "light" | "dark"

export interface Palette {
  /** The page behind everything. */
  readonly bg: string
  /** Cards and windows. */
  readonly surface: string
  /** The stage inside a live preview. */
  readonly stage: string
  readonly muted: string
  readonly mutedStrong: string
  readonly border: string
  readonly borderStrong: string
  readonly field: string
  readonly fieldBorder: string
  readonly fieldBorderFocus: string
  /** The dots of a stage's grid. */
  readonly dot: string
  readonly fg: string
  readonly fgMuted: string
  readonly fgSubtle: string
  readonly primary: string
  readonly primaryHover: string
  readonly primaryFg: string
  readonly accent: string
  readonly accentSoft: string
  readonly success: string
  readonly successFill: string
  readonly danger: string
  readonly dangerSoft: string
  /** The two ends of the headline's gradient, "plain TSX" on the page. */
  readonly gradientFrom: string
  readonly gradientTo: string
  readonly shadow: string
  readonly shadowStrong: string
}

export const palettes: Readonly<Record<Scheme, Palette>> = {
  light: {
    bg: "#fafafb",
    surface: "#ffffff",
    stage: "#f7f7f8",
    muted: "#f2f2f3",
    mutedStrong: "#e7e8e9",
    border: "#e2e3e4",
    borderStrong: "#ccced0",
    field: "#ffffff",
    fieldBorder: "#16171a2b",
    fieldBorderFocus: "#16171a85",
    dot: "#16171a16",
    fg: "#16171a",
    fgMuted: "#5c5e61",
    fgSubtle: "#707275",
    primary: "#16171a",
    primaryHover: "#2c2e31",
    primaryFg: "#fafafb",
    accent: "#1e59cd",
    accentSoft: "#eaf0fd",
    success: "#086733",
    successFill: "#1a9951",
    danger: "#b91319",
    dangerSoft: "#feedec",
    gradientFrom: "#1957d2",
    gradientTo: "#7f4bdc",
    shadow: "#15171c12",
    shadowStrong: "#15171c29",
  },
  dark: {
    bg: "#0c0c0d",
    surface: "#141517",
    stage: "#0f1011",
    muted: "#232426",
    mutedStrong: "#2f3033",
    border: "#252629",
    borderStrong: "#3e4043",
    field: "#161719",
    fieldBorder: "#ffffff21",
    fieldBorderFocus: "#ffffff66",
    dot: "#ffffff0f",
    fg: "#eff0f1",
    fgMuted: "#a3a5a8",
    fgSubtle: "#8a8c90",
    primary: "#eff0f1",
    primaryHover: "#dadbdd",
    primaryFg: "#16171a",
    accent: "#7daafd",
    accentSoft: "#1a263c",
    success: "#5fcf83",
    successFill: "#5fcf83",
    danger: "#fb817a",
    dangerSoft: "#3a211f",
    gradientFrom: "#82baff",
    gradientTo: "#bd96fe",
    shadow: "#00000066",
    shadowStrong: "#00000099",
  },
}

/** The code window, dark in both schemes, with the page's syntax colors. */
export const code = {
  bg: "#0f1013",
  fg: "#e3e4e7",
  chrome: "#a3a5a8",
  border: "#ffffff17",
  rule: "#ffffff12",
  dot: "#ffffff21",
  gutter: "#ffffff33",
  keyword: "#cc97f3",
  string: "#99dc8a",
  number: "#ff9e64",
  call: "#f5d073",
  type: "#76bafe",
  tag: "#76bafe",
  attr: "#83d4dd",
  comment: "#7d8086",
} as const

/** The page's radii, in points. */
export const radius = { chip: 5, control: 8, card: 14, window: 16, pill: 999 } as const

/**
 * The page's monospace, for code and labels: Menlo on iOS, and the system's own on Android, which
 * has no Menlo. The sans is the system's on both.
 */
export const monoFor = (os: string) => (os === "android" ? "monospace" : "Menlo")

/** How the app looks: its scheme's colors, and the platform's monospace. */
export interface Look extends Palette {
  readonly mono: string
}

/** The look of the light or dark scheme, with a platform's monospace. */
export const lookOf = (dark: boolean, mono: string): Look => ({
  ...palettes[dark ? "dark" : "light"],
  mono,
})
