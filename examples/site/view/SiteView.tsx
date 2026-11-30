import type { View } from "../module"
import { Dashboard } from "../../dashboard/module"
import { SiteRoute } from "../routes"

const About = () => (
  <section>
    <h2>About</h2>
    <p>
      Every panel on the examples page is a feature: a model, a controller and a TSX view. This page
      is one too, and the route decides what it shows.
    </p>
  </section>
)

export const SiteView: View = ({ state, action }) => (
  <div>
    <nav>
      <a href={SiteRoute.print(SiteRoute.Home())}>Examples</a>{" "}
      <a href={SiteRoute.print(SiteRoute.About())}>About</a>
    </nav>
    {SiteRoute.match(state.route, {
      // The key is the page, so leaving it and coming back mounts it fresh.
      Home: () => <Dashboard key="home" />,
      About: () => <About />,
      NotFound: () => (
        <section>
          <h2>Page not found</h2>
          <button type="button" onClick={action.goHome}>
            Back to the examples
          </button>
        </section>
      ),
    })}
  </div>
)
