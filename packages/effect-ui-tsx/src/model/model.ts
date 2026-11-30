import { Schema } from "effect"

type Scalar = string | number | boolean
type ScalarSchema<T> = T extends string
  ? Schema.String
  : T extends number
    ? Schema.Number
    : Schema.Boolean
type SingleKind<T> = [T] extends [string]
  ? T
  : [T] extends [number]
    ? T
    : [T] extends [boolean]
      ? T
      : never

export type Fields = Schema.Struct.Fields
export type State<F extends Fields> = Schema.Struct<F>["Type"]

/** A feature's state: a schema for each field and the value the feature starts with. */
export interface Model<F extends Fields> {
  fields: F
  initial: State<F>
}

function inferField(name: string, value: unknown) {
  if (typeof value === "string") {
    return [name, Schema.String]
  }

  if (typeof value === "number") {
    return [name, Schema.Number]
  }

  if (typeof value === "boolean") {
    return [name, Schema.Boolean]
  }

  throw new TypeError(`Provide an Effect schema for field "${name}"`)
}

/**
 * Declares a feature's state from its initial value. Strings, numbers and booleans infer their
 * schemas. Pass an Effect schema for each field as the second argument for anything richer.
 */
export function model<S extends Record<string, Scalar>>(
  initial: S & { [K in keyof S & string]: SingleKind<NoInfer<S[K]>> },
): Model<{ [K in keyof S]: ScalarSchema<S[K]> }>
export function model<const F extends Fields>(initial: NoInfer<State<F>>, fields: F): Model<F>
export function model(initial: object, fields?: Fields) {
  return {
    initial,
    fields:
      fields ??
      Object.fromEntries(Object.entries(initial).map(([name, value]) => inferField(name, value))),
  }
}
