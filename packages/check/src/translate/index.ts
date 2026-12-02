// The translation on its own, for an editor plugin or a script: what the checker reads each file
// as, and where each piece of it came from. It loads no more than TypeScript.
export { toSource, type Mapping, type Range } from "src/mapping/mapping"
export {
  isProjectSource,
  jsxSourceOf,
  usesEffectUiJsx,
  type JsxSource,
} from "src/predicates/sources"
export { translate, type Translation } from "src/translate/translate"
