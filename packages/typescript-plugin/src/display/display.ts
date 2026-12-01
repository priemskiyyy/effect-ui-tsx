import type ts from "typescript"

/**
 * The parts of a type as TypeScript shows it, without the namespace a translation imports the
 * checked JSX types as: `ActionMessage`, as the view's author knows it, for `__jsx.ActionMessage`.
 * The translation picks a name its file does not use, so nothing the author wrote is removed.
 */
export function unqualified(
  parts: ReadonlyArray<ts.SymbolDisplayPart>,
  namespace: string,
): ts.SymbolDisplayPart[] {
  const qualifier = `${namespace}.`
  return parts
    .filter(
      (part, index) =>
        !(part.text === namespace && parts[index + 1]?.text === ".") &&
        !(part.text === "." && parts[index - 1]?.text === namespace),
    )
    .map((part) =>
      part.text.includes(qualifier) ? { ...part, text: part.text.replaceAll(qualifier, "") } : part,
    )
}
