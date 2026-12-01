/**
 * Ends an exhaustive match. Once every member of a union is handled, what is left is `never`, so a
 * member added later is a type error at the call. Reaching it at run time is a defect.
 */
export function assertUnreachable(value: never): never {
  throw new Error("Unreachable: a case of an exhaustive match was not handled", { cause: value })
}
