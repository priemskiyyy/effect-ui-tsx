// Just enough highlighting for the TSX the showcase shows, as the landing page has it. Each pattern
// is one kind of token.
const kinds = ["comment", "string", "attr", "keyword", "tag", "number", "call", "type"] as const
const pattern =
  /(\/\/.*)|("[^"]*")|([A-Za-z]\w*)(?==[^=>])|\b(import|from|const|export|type|typeof)\b|((?<![\w)])<\/?[a-z]\w*)|\b(\d+)\b|([A-Za-z_$][\w$]*)(?=\()|\b([A-Z]\w*)\b/g

export type Token = { readonly kind?: (typeof kinds)[number]; readonly text: string }

export function highlight(line: string): ReadonlyArray<Token> {
  const tokens: Array<Token> = []
  let end = 0
  for (const match of line.matchAll(pattern)) {
    if (match.index > end) {
      tokens.push({ text: line.slice(end, match.index) })
    }
    const group = match.findIndex((value, index) => index > 0 && value !== undefined)
    tokens.push({ kind: kinds[group - 1]!, text: match[0] })
    end = match.index + match[0].length
  }
  if (end < line.length) {
    tokens.push({ text: line.slice(end) })
  }
  return tokens
}
