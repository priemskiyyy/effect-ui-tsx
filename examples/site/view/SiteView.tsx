import type { View } from "../module"
import { Dashboard } from "../../dashboard/module"
import { GitHubIcon, Logo } from "../../ui/icons"
import { effectUi, guide, repository } from "../../ui/links"
import { SiteRoute } from "../routes"
import { Hero } from "./Hero"

const About = () => (
  <section class="page">
    <h2>About</h2>
    <p class="lede">
      Every panel on the examples page is a feature: a model, a controller and a TSX view. This page
      is one too, and the route decides what it shows.
    </p>
    <ol class="steps">
      <li>
        <strong>Model</strong>
        <span>
          The state and its schema, such as <code>{"model({ count: 0 })"}</code>.
        </span>
      </li>
      <li>
        <strong>Controller</strong>
        <span>
          A chain that declares what the feature has: actions, props, events, commands, queries and
          subscriptions.
        </span>
      </li>
      <li>
        <strong>View</strong>
        <span>A plain TSX function of the state and the actions, checked against Effect UI.</span>
      </li>
    </ol>
    <p>
      The page is rendered ahead of time into static HTML with its state, then hydrated in the
      browser. The route lives in the address's fragment, so it works on any static host.
    </p>
    <div class="actions">
      <a class="button primary" href={guide}>
        Read the guide
      </a>
      <a class="button" href={repository}>
        Browse the source
      </a>
    </div>
  </section>
)

export const SiteView: View = ({ state, action }) => (
  <div class="site">
    <header class="topbar">
      <nav>
        <a class="brand" href={SiteRoute.print(SiteRoute.Home())}>
          <Logo />
          effect-ui-tsx
        </a>
        <a
          href={SiteRoute.print(SiteRoute.Home())}
          aria-current={state.route._tag === "Home" ? "page" : undefined}
        >
          Examples
        </a>
        <a
          href={SiteRoute.print(SiteRoute.About())}
          aria-current={state.route._tag === "About" ? "page" : undefined}
        >
          About
        </a>
        <a class="optional" href={guide}>
          Guide
        </a>
        <a class="github" href={repository}>
          <GitHubIcon />
          GitHub
        </a>
      </nav>
    </header>
    {SiteRoute.match(state.route, {
      // The key is the page, so leaving it and coming back mounts it fresh.
      Home: () => (
        <>
          <Hero key="hero" />
          <Dashboard key="home" />
        </>
      ),
      About: () => <About />,
      NotFound: () => (
        <section class="page not-found">
          <p class="status-code">404</p>
          <h2>Page not found</h2>
          <p class="lede">No route matches this address, so the catch-all route caught it.</p>
          <button type="button" class="primary" onClick={action.goHome}>
            Back to the examples
          </button>
        </section>
      ),
    })}
    <footer class="footer">
      <div>
        <a class="brand" href={SiteRoute.print(SiteRoute.Home())}>
          <Logo />
          effect-ui-tsx
        </a>
        <p>Effect UI components as a model, a controller and a plain TSX view.</p>
      </div>
      <p>
        MIT licensed. Built on <a href={effectUi}>Effect UI</a>, which is experimental. This page
        was rendered ahead of time and hydrated in your browser.
      </p>
    </footer>
  </div>
)
