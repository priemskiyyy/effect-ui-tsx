// Icons for the examples page. Each is a function view, drawn with the current text colour.

export const Logo = () => (
  <svg class="logo" viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="6.5" />
    <path d="M9.5 8 5.5 12l4 4M14.5 8l4 4-4 4" />
    <circle cx="12" cy="12" r="1.6" />
  </svg>
)

export const GitHubIcon = () => (
  <svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
    <path
      fill="currentColor"
      d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
    />
  </svg>
)

const Stroke = ({ d }: { d: string }) => (
  <svg class="icon stroke" viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)

export const ArrowRight = () => <Stroke d="M5 12h14M13 6l6 6-6 6" />
export const ArrowUpRight = () => <Stroke d="M7 17 17 7M8 7h9v9" />
export const Package = () => (
  <Stroke d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3ZM4 7.5 12 12l8-4.5M12 12v9" />
)
export const Sparkle = () => (
  <Stroke d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7L19 15Z" />
)
export const Shield = () => (
  <Stroke d="M12 3 19 6v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3ZM9 12l2 2 4-4" />
)
export const Bolt = () => <Stroke d="M13 3 5 14h6l-1 7 8-11h-6l1-7Z" />
export const Close = () => <Stroke d="M6.5 6.5l11 11m0-11-11 11" />
