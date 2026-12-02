import { nitro, type ModalStyle, type ModalTransition } from "../nitro.ts"
import { oneOf, type Style } from "../style/values.ts"
import { insetsChanged, type Commits } from "./commit.ts"
import { fire } from "./events.ts"
import type { NitroNode } from "./node.ts"
import { insertView } from "./views.ts"

// The kit's `Modal` on NitroUI. A modal's views live in a view controller of its own, laid out as
// a root of the tree beside the window's, and presented over the app once its content is laid out.
// It is controlled by mounting, as on Fabric: placing it presents it, and removing it dismisses
// it. A sheet the app lets the user swipe away asks the Model to close it with `requestClose`.

/** How a modal is presented, from the kit's props, with React Native's defaults. */
export function presentationOf(props: Style): {
  readonly style: ModalStyle
  readonly transition: ModalTransition
  readonly transparent: boolean
  readonly swipeable: boolean
} {
  const transparent = props["transparent"] === true
  return {
    style: oneOf(
      props["presentationStyle"],
      ["fullScreen", "pageSheet", "formSheet", "overFullScreen"],
      transparent ? "overFullScreen" : "fullScreen",
    ),
    transition: oneOf(props["animationType"], ["slide", "fade", "none"], "none"),
    transparent,
    swipeable: props["allowSwipeDismissal"] === true,
  }
}

// The modals presented, which a move within the tree leaves presented.
const opened = new WeakSet<NitroNode>()

/** Presents `node`'s modal, once the commit that placed it has laid its content out. */
export function openModal(node: NitroNode, commits: Commits): void {
  const { controller, view } = node
  if (controller === undefined || view === undefined || opened.has(node)) {
    return
  }
  opened.add(node)
  insertView(controller.view, view, undefined)
  commits.addRoot(controller.view)
  const resized = controller.addOnSizeChangedListener(commits.requestLayout)
  const moved = controller.addOnSafeAreaInsetsChangedListener(() => insetsChanged(node, commits))
  // UIKit drops a dismiss that comes while it is still presenting, so one that comes then waits.
  let presenting = false
  const dismiss = () => nitro().kit.dismissModal(controller, presentationOf(node.props).transition)
  node.cleanups.push(
    () => resized.remove(),
    () => moved.remove(),
    () => {
      commits.removeRoot(controller.view)
      if (!presenting) {
        dismiss()
      }
    },
  )
  commits.afterCommit(() => {
    if (node.disposed) {
      return
    }
    const { style, transition, transparent, swipeable } = presentationOf(node.props)
    presenting = true
    nitro().kit.presentModal(
      controller,
      style,
      transition,
      transparent,
      swipeable,
      () => {
        presenting = false
        if (node.disposed) {
          return dismiss()
        }
        fire(node, "show", {})
      },
      () => {
        presenting = false
        fire(node, "requestClose", {})
      },
    )
  })
}
