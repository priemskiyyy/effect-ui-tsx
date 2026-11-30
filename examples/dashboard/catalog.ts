import { Component } from "@effect/ui"
import { Effect } from "effect"
import { GetFact } from "../facts/GetFact"
import { Facts } from "../facts/module"
import { fruit } from "../filtered-list/model/model"
import { SearchCatalog } from "../search/catalog"
import { Search } from "../search/module"

// The page has no server, so the search gets a slow catalog that lives in memory.
const inMemory = SearchCatalog.toLayer(({ query }) =>
  Effect.succeed(fruit.filter((name) => name.toLowerCase().includes(query.toLowerCase()))).pipe(
    Effect.delay("600 millis"),
  ),
)

/** The search with its catalog provided, which makes it usable as a tag. */
export const CatalogSearch = Search.pipe(Component.provide([inMemory]))

/** The facts with their query provided the same way. */
export const FruitFacts = Facts.pipe(Component.provide([GetFact.inMemory("400 millis")]))
