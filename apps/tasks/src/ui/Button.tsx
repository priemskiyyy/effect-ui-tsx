import type { ActionMessage, JSX } from "effect-ui-tsx/jsx-runtime"

const looks = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-500",
  quiet:
    "border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800",
  danger: "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950",
}

// A function view: plain markup with no state of its own, shared by every feature.
export const Button = (props: {
  look?: keyof typeof looks
  type?: "button" | "submit"
  disabled?: boolean
  label?: string
  onClick?: ActionMessage | (() => ActionMessage)
  children?: JSX.Child
}) => (
  <button
    type={props.type ?? "button"}
    disabled={props.disabled ?? false}
    aria-label={props.label}
    onClick={props.onClick}
    class={[
      "rounded-md px-3 py-1.5 text-sm font-medium transition disabled:opacity-40",
      looks[props.look ?? "quiet"],
    ]}
  >
    {props.children}
  </button>
)
