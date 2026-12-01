import { resolve } from "node:path"

/**
 * A path as TypeScript writes one: absolute, with forward slashes on Windows too. TypeScript turns
 * a path into this form as it reads it, and some of its own checks fail when one in the other form
 * reaches them, such as a syntax error in a tsconfig.json named with backslashes.
 */
export const typescriptPath = (path: string) => resolve(path).replaceAll("\\", "/")
