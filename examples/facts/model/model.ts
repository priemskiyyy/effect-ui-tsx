import { model } from "effect-ui-tsx"

export const fruits = ["Apple", "Banana", "Cherry", "Durian"]

// Only the choice is state. The fact itself is a query result, which Effect UI keeps.
export const factsModel = model({ fruit: "Apple" })
