import { Counter } from "../../counter"
import { ArrowRight, Bolt, GitHubIcon, Package, Shield, Sparkle } from "../../ui/icons"
import { effectUi, guide, repository } from "../../ui/links"
import { highlight } from "./highlight"

// The counter example as the README shows it. The preview beside it runs that component.
const counterSource = `import { component, controller, model, type View } from "effect-ui-tsx"

const counterModel = model({ count: 0 })

const counterController = controller(counterModel).actions(({ on, reset }) => ({
  increment: on({}, (state) => ({ count: state.count + 1 })),
  restart: reset("count"),
}))

const CounterView: View<typeof counterController> = ({ state, action }) => (
  <div>
    <button type="button" onClick={action.increment}>
      Clicked {state.count} times
    </button>
    <button type="button" disabled={state.count === 0} onClick={action.restart}>
      Restart
    </button>
  </div>
)

export const Counter = component({
  name: "Counter",
  controller: counterController,
  view: CounterView,
})`

const features = [
  {
    icon: Package,
    title: "Works with no tooling",
    text: "A JSX runtime and three functions. Any bundler that handles TSX works as it is.",
  },
  {
    icon: Sparkle,
    title: "An optional compiler",
    text: "Declare module({ name }) and it finds the model, controller and view by convention.",
  },
  {
    icon: Shield,
    title: "Typed from the model outwards",
    text: "State, every action and every event payload are inferred, and checked where you write them.",
  },
  {
    icon: Bolt,
    title: "Rendered, then hydrated",
    text: "Render features to HTML and adopt them in the browser. This page is built that way.",
  },
]

const Code = ({ source }: { source: string }) => (
  <pre>
    <code>
      {source.split("\n").map((line, index) => (
        <span key={index} class="line">
          {highlight(line).map(({ kind, text }) =>
            kind ? <span class={kind}>{text}</span> : text,
          )}
        </span>
      ))}
    </code>
  </pre>
)

export const Hero = () => (
  <div class="hero">
    <div class="hero-copy">
      <a class="pill" href={effectUi}>
        <span class="pill-tag">New</span>
        Open source, built for Effect UI
        <ArrowRight />
      </a>
      <h1>
        Effect UI components, written as <em>plain TSX</em>.
      </h1>
      <p class="lede">
        A model for the state, a controller for everything that can happen, and a view that is just
        TSX. It is all typed from the model outwards, and every panel on this page is one.
      </p>
      <div class="actions">
        <a class="button primary large" href={guide}>
          Read the guide
          <ArrowRight />
        </a>
        <a class="button large" href={repository}>
          <GitHubIcon />
          View on GitHub
        </a>
      </div>
    </div>
    <div class="showcase">
      <figure class="window code-window">
        <figcaption class="chrome">
          <span class="dots" aria-hidden="true">
            <span class="dot" />
            <span class="dot" />
            <span class="dot" />
          </span>
          counter.tsx
        </figcaption>
        <Code source={counterSource} />
      </figure>
      <div class="window preview">
        <div class="chrome">
          <span class="live">Live</span>
          <span class="chrome-note">BrowserHost</span>
        </div>
        <div class="canvas">
          <Counter key="hero" />
        </div>
        <p class="caption">
          The component on the left, running. Its messages show up in the message log below, and in
          the devtools in the corner.
        </p>
      </div>
    </div>
    <ul class="features">
      {features.map(({ icon: Icon, title, text }) => (
        <li key={title}>
          <span class="feature-icon">
            <Icon />
          </span>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ul>
  </div>
)
