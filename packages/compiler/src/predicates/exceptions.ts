import { Predicate } from "effect"

/** A failure that a competing writer or a hand-written file caused, which a later run may not meet. */
export const isOutputConflict = Predicate.isTagged("OutputConflictException")

/** A failure with a position in an authored file. */
export const isInvalidSource = Predicate.isTagged("InvalidSourceException")
