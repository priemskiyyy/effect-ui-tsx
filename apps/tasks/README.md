# Tasks

A small task board built with effect-ui-tsx and an ordinary frontend stack: Vite, Tailwind and TypeScript. It exists to show the pieces working together, and to catch what only a real application catches.

```sh
pnpm install
pnpm dev:app
```

| Part                 | Where                                | Shows                                                             |
| -------------------- | ------------------------------------ | ----------------------------------------------------------------- |
| Vite plugin          | [vite.config.ts](vite.config.ts)     | Features are found and compiled as you edit, with no list to keep |
| Tailwind             | [src/style.css](src/style.css)       | Utility classes in `class`, and a dark theme switched by state    |
| Routing              | [src/shell](src/shell/)              | A feature as the shell: links, a page per route, the page title   |
| Queries and commands | [src/api/tasks.ts](src/api/tasks.ts) | Tagged queries, and commands that invalidate them                 |
| A list page          | [src/board](src/board/)              | A query, a form, filters and function views                       |
| A detail page        | [src/task](src/task/)                | Props from the route, a query read by id, an event to its parent  |
| Drag and drop        | [src/board](src/board/)              | Rows carry their id, and a zone finishes the task dropped on it   |
| Devtools             | [src/main.ts](src/main.ts)           | Effect UI's own devtools, provided in development only            |

The tasks live in memory and answer after a short delay, standing in for a server. Reloading the page resets them.

The task board is checked with [effect-ui-tsx-check](../../packages/check/README.md), with requirements inferred. The shell shows each page as a plain tag, and what a page needs reaches the shell through its view, so the tasks API is provided once, in `main.ts`. Leave it out there, and `tsc` still passes, while the checker reports the mount in `main.ts`, naming each query and command the pages need: `AddTask | CompleteTask | GetTask | ListTasks | RemoveTask | SaveTask`.
