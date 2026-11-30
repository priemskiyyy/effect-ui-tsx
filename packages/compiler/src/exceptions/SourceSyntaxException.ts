import type { DiagnosticCode } from "src/source/diagnostics"
/** Where in an authored file a problem was found. Lines start at 1 and columns at 0. */
export interface SourceLocation {
  file: string
  line: number
  column: number
  lineText: string
}

/** Thrown while reading an authored file. `inspectSource` turns it into an `InvalidSourceException`. */
export class SourceSyntaxException extends SyntaxError {
  code: DiagnosticCode
  location: SourceLocation
  constructor(code: DiagnosticCode, location: SourceLocation, detail: string) {
    super(`${location.file}:${location.line}:${location.column + 1} [${code}] ${detail}`)
    this.code = code
    this.location = location
  }
}
