import type { Predicate } from "effect"

// The identifier-shaped members of the pinned Effect UI TaggedEnum.ReservedTag.
const reserved = new Set(
  "DecodingServices Encoded EncodingServices Iso Rebuild Type __defineGetter__ __defineSetter__ __lookupGetter__ __lookupSetter__ __proto__ annotate annotateKey apply arguments ast bind call caller cases check constructor guards hasOwnProperty is isAnyOf isPrototypeOf length make makeEffect makeOption match matchOrElse name pipe propertyIsEnumerable prototype rebuild tag toLocaleString toString valueOf".split(
    " ",
  ),
)

/** An action name Effect UI keeps for its own message table. */
export const isReservedAction: Predicate.Predicate<string> = (name) => reserved.has(name)

/** A component name: letters and digits, starting with a capital. */
export const isPascalCase: Predicate.Predicate<string> = (name) => /^[A-Z][A-Za-z0-9]*$/.test(name)
