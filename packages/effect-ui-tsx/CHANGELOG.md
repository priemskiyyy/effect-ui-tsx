# Changelog

## 0.2.0

- **`effect-ui-tsx/checked` and `effect-ui-tsx/checked/jsx-runtime`**: the types [effect-ui-tsx-check](../check/README.md) reads views against. They are types only, and nothing changes at run time.
- **`Register`** declares `requirements: "inferred"` for a project checked with effect-ui-tsx-check. A tag then takes a component whose Layers are not provided yet, and what it requires becomes its feature's requirement.
- **A component used as a tag before it is provided** is an error that names the services it still requires.
- **The JSX vocabulary is built from types generic in the message**, so plain JSX and the checker share one definition. Each tag's event names are worked out once, which makes checking faster.

## 0.1.1

- Package homepage and issue links.
