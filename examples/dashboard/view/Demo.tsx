import type { JSX } from "effect-ui-tsx/jsx-runtime"
import { ArrowUpRight } from "../../ui/icons"
import { source } from "../../ui/links"

// A function view with no state of its own: it frames an example with a note, the parts of the
// API it shows and a link to its source. The example itself is its children.
export const Demo = (props: {
  name: string
  note: string
  uses: string
  source: string
  children?: JSX.Child
}) => (
  <div class="demo" data-demo={props.name}>
    <p class="note">{props.note}</p>
    <div class="stage">{props.children}</div>
    <footer>
      <code>{props.uses}</code>
      <a href={source(props.source)}>
        Source
        <ArrowUpRight />
      </a>
    </footer>
  </div>
)
