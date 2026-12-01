import type { Predicate } from "effect"

// ECMAScript's IdentifierName: what a property name can be without quotes.
const identifierName = /^[\p{ID_Start}$_][\p{ID_Continue}$‌‍]*$/u

/** Text that can be written as a property name without quotes. */
export const isIdentifierName: Predicate.Predicate<string> = (text) => identifierName.test(text)
