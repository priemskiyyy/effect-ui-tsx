import { model } from "effect-ui-tsx"

export const fruit = [
  "Apple",
  "Apricot",
  "Banana",
  "Blueberry",
  "Cherry",
  "Grape",
  "Lemon",
  "Peach",
]

export const filteredListModel = model({ filter: "" })
