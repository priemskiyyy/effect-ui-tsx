import { component } from "effect-ui-tsx/native"
import { deckController } from "./controller.ts"
import { DeckView } from "./DeckView.tsx"

export const Deck = component({ name: "Deck", controller: deckController, view: DeckView })
