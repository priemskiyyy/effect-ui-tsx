import type ts from "typescript"
import { exportedCall, importedFunction } from "src/source/syntax"

/** The name of the model a feature exports from `model/model.ts`. */
export function modelExport(source: ts.SourceFile) {
  return exportedCall(source, importedFunction(source, "effect-ui-tsx", "model").local).name
}
