# React host

A React application that adopts effect-ui-tsx one feature at a time. React owns the page, the document head and the routing (React Router). Two features are embedded as islands.

```sh
pnpm install
pnpm build
pnpm --filter react-host-example dev
```

| Part        | Where                                        | Shows                                                              |
| ----------- | -------------------------------------------- | ------------------------------------------------------------------ |
| The island  | [src/EffectIsland.tsx](src/EffectIsland.tsx) | Mounting a feature in `useEffect`, and unmounting it on cleanup    |
| Routes      | [src/App.tsx](src/App.tsx)                   | Two React Router routes and a `<NavLink>` nav, each with an island |
| A prop      | [src/features/counter](src/features/counter) | `owner` and `step` come from React state                           |
| An event    | [src/features/profile](src/features/profile) | `saved` reaches a React callback through `onEmit` and sets state   |
| Vite plugin | [vite.config.ts](vite.config.ts)             | `effectUiTsx()` next to `@vitejs/plugin-react` and Tailwind        |

## What a React team must know

- **Each feature TSX file starts with `/** @jsxImportSource effect-ui-tsx */`.** The app's `tsconfig.json` keeps React's JSX, and TypeScript needs the comment to check a feature's view. The Vite plugin already compiles those files with the right JSX.
- **Features write `class`, not `className`**, and name events as Effect UI does: `onInput`, `onKeydown`. TypeScript reports the React spelling.
- **React owns the head.** The island mounts with `{ head: false }`, so a feature's `.head()` never writes the title.
- **An island's props are plain data, and a change mounts the feature again.** Its state starts over. Changing the step on the home page resets the count. Events go the other way: a root feature has no parent tag, so the island hands them to `onEmit` as `{ _tag: "saved", name }`.
- **Keep features out of Fast Refresh**, as `vite.config.ts` does with `exclude`. Otherwise an edit to a view is accepted as a React update and the island keeps showing the old view.
- **The island takes features that need no Layer.** Its `Feature` type says so. Nothing here covers a feature with commands or queries.

Every island runs in one runtime, [src/runtime.ts](src/runtime.ts). In development it provides Effect UI's devtools, so there is one inspector for the whole page, however many islands are mounted.
