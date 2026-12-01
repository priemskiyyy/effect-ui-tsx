/**
 * What a run of JSX text renders as. Each line loses the whitespace at its edges, except at the
 * outer ends of the text, whitespace-only lines are dropped, and the lines that are left are joined
 * by a single space, as JSX compilers do.
 */
export function jsxText(raw: string) {
  const lines = raw.split(/\r\n|\n|\r/)
  return lines
    .map((line, index) => {
      const start = index === 0 ? line : line.trimStart()
      return index === lines.length - 1 ? start : start.trimEnd()
    })
    .filter((line) => line.trim() !== "")
    .join(" ")
}
