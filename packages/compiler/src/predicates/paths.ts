import { Predicate, String as Str } from "effect"
import { sep } from "node:path"
import { generatedExtension } from "src/feature/layout"

/** A file the compiler writes. */
export const isGeneratedPath: Predicate.Predicate<string> = Str.endsWith(generatedExtension)

/** A controller that discovery picks up from a feature's `controller` folder. */
export const isControllerFile: Predicate.Predicate<string> = Str.endsWith("Controller.ts")

/** A path below the given directory. */
export const isInside = (root: string): Predicate.Predicate<string> => Str.startsWith(root + sep)

/** A file a person wrote inside the feature. */
export const isAuthoredIn = (root: string): Predicate.Predicate<string> =>
  Predicate.and(isInside(root), Predicate.not(isGeneratedPath))

/** A file the compiler wrote inside the feature. */
export const isGeneratedIn = (root: string): Predicate.Predicate<string> =>
  Predicate.and(isInside(root), isGeneratedPath)
