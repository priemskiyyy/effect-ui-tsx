import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"
import { Counter } from "../../examples/counter"

// A component written with Effect UI directly: it has props and reports an event to its parent.
const RatingMessage = UiSchema.TaggedEnum({ Picked: { stars: Schema.Number } })
const RatingEvents = UiSchema.TaggedEnum({ Rated: { stars: Schema.Number } })
export const Rating = Html.component({
  name: "Rating",
  props: Schema.Struct({ max: Schema.Number }),
  model: Schema.Struct({}),
  message: RatingMessage,
  events: RatingEvents,
}).make({
  init: () => ({}),
  update: ($, { stars }) => $.emit(RatingEvents.Rated({ stars })),
  view: (h) =>
    h.div.children(
      Array.from({ length: h.props.max }, (_, index) =>
        h.button.on("click", RatingMessage.Picked({ stars: index + 1 })).children(`${index + 1}`),
      ),
    ),
})

// A TSX feature uses it as a tag, and maps its event to an action.
const reviewController = controller(model({ stars: 0 })).actions(({ set }) => ({
  rate: set("stars"),
}))
const ReviewView: View<typeof reviewController> = ({ state, action }) => (
  <section>
    <Rating max={3} onRated={({ stars }) => action.rate(stars)} />
    <output>{state.stars}</output>
  </section>
)
export const Review = component({ name: "Review", controller: reviewController, view: ReviewView })

// A TSX feature with props, an initial state computed from them, and an event of its own.
const stepperController = controller(model({ count: 0 }))
  .props({ start: Schema.Number, max: Schema.Number })
  .events({ reached: { count: Schema.Number } })
  .init(({ start }) => ({ count: start }))
  .actions(({ on, set }) => ({
    // The event is reported only at the limit.
    step: on({}, ({ count }, _message, { max }) => ({ count: Math.min(count + 1, max) })).emit(
      "reached",
      ({ count }, _message, { max }) => (count === max ? { count } : undefined),
    ),
    // set reports nothing when the count is already there.
    jump: set("count").emit("reached", ({ count }) => ({ count })),
  }))
const StepperView: View<typeof stepperController> = ({ state, action, props }) => (
  <div>
    <button type="button" onClick={action.step}>
      {state.count} of {props.max}
    </button>
    <button type="button" onClick={action.jump(props.start)}>
      Back to {props.start}
    </button>
  </div>
)
export const Stepper = component({
  name: "Stepper",
  controller: stepperController,
  view: StepperView,
})

// A hand-written component embeds TSX features the way it embeds any other component.
const PageMessage = UiSchema.TaggedEnum({ Reached: { count: Schema.Number } })
export const Page = Html.component({
  name: "Page",
  model: Schema.Struct({ reached: Schema.Array(Schema.Number) }),
  message: PageMessage,
}).make({
  init: () => ({ reached: [] }),
  update: ($, { count }) => ({ reached: [...$.model.reached, count] }),
  view: (h, { reached }) =>
    h.main(
      Counter(h, { key: "counter" }),
      Review(h, { key: "review" }),
      Stepper(h, {
        key: "stepper",
        props: { start: 1, max: 3 },
        onEmit: { reached: ({ count }) => PageMessage.Reached({ count }) },
      }),
      h.p(reached.join(",")),
    ),
})
