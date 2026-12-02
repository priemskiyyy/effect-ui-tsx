import { iOS } from "nitro-core"
import type { View } from "nitro-ui-renderer/hybrids"

export * from "#nitro/RichText"

/** A run of text with one look: a text and the texts nested in it each make their own runs. */
export interface TextRun {
  text: string
  /** 0xRRGGBBAA. */
  color: number
  fontSize: number
  /** 100 to 900, as CSS and React Native count. */
  fontWeight: number
  /** A family installed on the device, such as Menlo, or the system font when undefined. */
  fontFamily?: string
  italic: boolean
  /** Extra space after each letter, in points. */
  letterSpacing: number
  underline: boolean
  strikethrough: boolean
  /** Digits all as wide as each other, as `fontVariant: ["tabular-nums"]` asks. */
  tabularNumbers: boolean
}

/** How lines sit across the view. `auto` follows the writing direction. */
export type RichTextAlign = "auto" | "left" | "center" | "right" | "justify"

/**
 * A label for runs of differently styled text, measured by its content as React Native measures
 * text, and drawn from the top of its box inside its padding.
 */
@iOS({ language: "swift", implementation: { className: "HybridRichText" } })
export declare class RichText extends View {
  public constructor()
  /**
   * Shows `runs` as one paragraph. A `lineHeight` of 0 keeps the fonts' own, and a
   * `numberOfLines` of 0 allows any number, truncating the last line otherwise.
   */
  setContent(runs: TextRun[], lineHeight: number, align: RichTextAlign, numberOfLines: number): void
}
