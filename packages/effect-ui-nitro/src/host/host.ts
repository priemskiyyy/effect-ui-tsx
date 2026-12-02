import * as Native from "@effect/ui-native/Native"
import type * as Renderer from "@effect/ui/Renderer"
import type * as Context from "effect/Context"
import {
  Application,
  makeImageView,
  nitro,
  RichText,
  ScrollView,
  ScrollViewContent,
  type TextInput,
  ViewController,
} from "../nitro.ts"
import { switchLookOf } from "../style/controls.ts"
import { rename, setAnimation, stopMotion } from "./animation.ts"
import { insetsChanged, makeCommits } from "./commit.ts"
import { fire, isPressable } from "./events.ts"
import { unwire, type Surface } from "./gestures.ts"
import { isElement, link, NitroNode, unlink, type Element } from "./node.ts"
import { showValue } from "./paint.ts"
import { openModal } from "./modal.ts"
import { insertView, removeView } from "./views.ts"

// Effect UI's Renderer.Host on NitroUI, for one window. The renderer makes, sets and moves nodes;
// the host mirrors them into NitroUI's views, and sets the views at the end of each flush (see
// commit.ts). It also gives the kit `Native.Host`, the operations on a node's view.

export interface NitroHost {
  readonly host: Renderer.Host<NitroNode>
  readonly root: NitroNode
  readonly operations: Context.Service.Shape<typeof Native.Host>
  /** Animates the layouts of the next moment over `seconds`, as the keyboard slides. */
  readonly easeLayouts: (seconds: number) => void
}

export function makeNitroHost(controller: ViewController): NitroHost {
  const root = new NitroNode("#root")
  root.view = controller.view
  root.controller = controller
  const surface: Surface = {
    root: controller.view,
    requestLayout: () => commits.requestLayout(),
  }
  const commits = makeCommits(surface)

  // An edit the user made. A controlled input whose Model didn't take the edit goes back to the
  // Model's value, once the edit's message has run.
  const edited = (node: NitroNode, input: TextInput, text: string) => {
    if (node.input.muted) {
      return
    }
    fire(node, "input", { value: text })
    if (node.input.value !== undefined) {
      setTimeout(() => {
        if (!node.disposed) {
          showValue(node, input)
        }
      }, 0)
    }
  }

  // A toggle or a pull the Model didn't follow goes back to the Model's value, once its message has
  // run: a switch's `value` and a refresh control's `refreshing` are the Model's, as an input's
  // `value` is.
  const putBack = (node: NitroNode) =>
    setTimeout(() => {
      if (!node.disposed) {
        commits.repaint(node)
        commits.commit()
      }
    }, 0)

  // A pull on a scroll view's refresh control. The control shows its spinner at once.
  const pulled = (scroll: NitroNode) => {
    const control = scroll.refreshControl
    if (control === undefined) {
      return
    }
    scroll.painted.refresh.forget()
    fire(control, "refresh", {})
    putBack(scroll)
  }

  // The views each element is made with. A text gets its view once it is placed, as only the
  // outermost text of a nested run draws one.
  const makers: { readonly [E in Element]: (node: NitroNode) => void } = {
    view: (node) => {
      node.view = Application.createView()
    },
    safeArea: (node) => {
      node.view = Application.createView()
    },
    scroll: (node) => {
      const scroll = new ScrollView()
      const content = new ScrollViewContent()
      insertView(scroll, content, undefined)
      node.view = scroll
      node.content = content
      nitro().kit.setRefreshListener(scroll, () => pulled(node))
      node.cleanups.push(
        () => nitro().kit.setRefreshListener(scroll, undefined),
        () => nitro().kit.setScrollListener(scroll, [], undefined),
      )
    },
    text: () => {},
    input: (node) => {
      const input = Application.createTextInput(node.initial["multiline"] === true)
      node.view = input
      const typed = input.addOnTextChangedListener((change) => edited(node, input, change.text))
      const resized = input.addOnLayoutInvalidatedListener(commits.requestLayout)
      // Focus, blur and the return key, which NitroUI's input doesn't report, from HostKit.
      nitro().kit.setInputListener(input, (event) => {
        // As on Fabric, editing ends with the text it ended with, just before the blur.
        if (event === "blur") {
          fire(node, "endEditing", { value: input.text })
        }
        fire(node, event, event === "submit" ? { value: input.text } : {})
      })
      node.cleanups.push(
        () => typed.remove(),
        () => resized.remove(),
        () => nitro().kit.setInputListener(input, undefined),
      )
    },
    image: (node) => {
      node.view = makeImageView()
    },
    // The switch is made now, so its size is known when the node is first laid out.
    switch: (node) => {
      const view = Application.createView()
      node.view = view
      node.control = nitro().kit.setSwitch(view, switchLookOf(node.initial))
      nitro().kit.setSwitchListener(view, (on) => {
        // The switch shows the toggle at once.
        node.painted.switchLook.forget()
        fire(node, "change", { checked: on })
        putBack(node)
      })
      node.cleanups.push(() => nitro().kit.setSwitchListener(view, undefined))
    },
    activityIndicator: (node) => {
      node.view = Application.createView()
    },
    // A modal's views go in a view controller of its own, presented once it is placed.
    modal: (node) => {
      node.view = Application.createView()
      node.controller = new ViewController()
    },
  }

  const create = (tag: Element, props: Readonly<Record<string, unknown>>) => {
    const node = new NitroNode(tag, props)
    makers[tag](node)
    commits.repaint(node)
    return node
  }

  // Elements NitroUI has no view for yet draw as plain views, with a warning.
  const warned = new Set<string>()
  const createElement = (tag: string, props: Readonly<Record<string, unknown>>) => {
    if (isElement(tag)) {
      return create(tag, props)
    }
    if (tag === "refreshControl") {
      return new NitroNode(tag, props)
    }
    if (!warned.has(tag)) {
      warned.add(tag)
      console.warn(`effect-ui-tsx on NitroUI: <${tag}> has no NitroUI view yet; drawn as a view`)
    }
    return create("view", props)
  }

  // A change to a text redraws its label, and the label of a control around it that reads its
  // texts as its own.
  const retext = (node: NitroNode) => {
    const label = node.textRoot
    if (label === undefined) {
      return
    }
    commits.repaint(label)
    for (let around = label.parent; around !== undefined; around = around.parent) {
      if (isPressable(around) || around.props["accessible"] === true) {
        commits.repaint(around)
      }
    }
  }

  // Props the host reads as well as paints.
  const read: Readonly<Record<string, (node: NitroNode, value: unknown) => void>> = {
    value: (node, value) => {
      node.input.value = typeof value === "string" ? value : undefined
    },
    animation: setAnimation,
    animationName: rename,
  }

  // Takes a node out of its parent, keeping it to be put back elsewhere. Inside a text, a node is
  // part of the label and has no view of its own there.
  const takeOut = (node: NitroNode) => {
    const parent = node.parent
    if (parent === undefined) {
      return
    }
    const container = parent.container
    if (parent.textRoot === undefined && container !== undefined && node.placed !== undefined) {
      removeView(container, node.placed)
    }
    retext(parent)
    unlink(node)
    repaintAround(node, parent)
  }

  // A refresh control is drawn by the scroll view it's in.
  const repaintAround = (node: NitroNode, parent: NitroNode | undefined) => {
    if (node.tag === "refreshControl" && parent !== undefined) {
      commits.repaint(parent)
    }
  }

  const dispose = (node: NitroNode) => {
    for (const each of node.subtree()) {
      each.disposed = true
      unwire(each)
      stopMotion(each)
      for (const cleanup of each.cleanups.splice(0)) {
        cleanup()
      }
      rename(each, undefined)
      commits.forget(each)
    }
  }

  const host: Renderer.Host<NitroNode> = {
    elements: [Native.name],
    controlled: new Set(["value"]),
    runsMounts: true,
    createElement,
    createText(text) {
      const node = new NitroNode("#text")
      node.text = text
      return node
    },
    setText(node, text) {
      node.text = text
      retext(node)
    },
    setAttr: (node, name, value) => host.setProp(node, name, value),
    setProp(node, name, value) {
      read[name]?.(node, value)
      if (value === undefined) {
        delete node.props[name]
      }
      if (value !== undefined) {
        node.props[name] = value
      }
      commits.repaint(node)
      repaintAround(node, node.parent)
      retext(node)
    },
    insertBefore(parent, node, ref) {
      if (node.parent !== undefined) {
        takeOut(node)
      }
      link(parent, node, ref)
      repaintAround(node, parent)
      // A string, or a text inside a text, is part of its text's label and has no view.
      if (parent.textRoot !== undefined) {
        retext(parent)
        return
      }
      if (node.tag === "text" && node.view === undefined) {
        node.view = new RichText()
        commits.repaint(node)
        commits.rewire(node)
      }
      const container = parent.container
      if (container !== undefined && node.placed !== undefined) {
        insertView(container, node.placed, NitroNode.firstView(node.next))
      }
      if (node.tag === "modal") {
        openModal(node, commits)
      }
    },
    remove(node) {
      takeOut(node)
      dispose(node)
    },
    parentOf: (node) => node.parent,
    nextOf: (node) => node.next,
    setEvents(node, handlers, dispatch, options) {
      node.events = { handlers, dispatch, options }
      // A scroll view reports the scroll events its handlers ask for.
      commits.repaint(node)
      // A text gets its view, and then its recognizers, once it is placed; a nested text and a
      // refresh control have none.
      if (node.view !== undefined) {
        commits.rewire(node)
      }
      commits.measure(node)
    },
    commit: commits.commit,
  }

  controller.addOnSizeChangedListener(commits.requestLayout)
  controller.addOnSafeAreaInsetsChangedListener(() => {
    insetsChanged(root, commits)
  })

  // The kit hands back the nodes this host made, typed as Fabric's.
  const own = (node: unknown): NitroNode => node as NitroNode
  const inputOf = (node: unknown): TextInput | undefined =>
    own(node).tag === "input" ? (own(node).view as TextInput) : undefined
  const scrollOf = (node: unknown): ScrollView | undefined =>
    own(node).tag === "scroll" ? (own(node).view as ScrollView) : undefined
  // HostKit keeps a scroll within its content, so the end is as far as it goes.
  const end = 1e9

  const operations: Context.Service.Shape<typeof Native.Host> = {
    focus: (node) => inputOf(node)?.focus(),
    blur: (node) => inputOf(node)?.blur(),
    scrollTo: (node, x, y, animated = true) => {
      const scroll = scrollOf(node)
      if (scroll !== undefined) {
        nitro().kit.scrollTo(scroll, x, y, animated)
      }
    },
    scrollToEnd: (node, animated = true) => {
      const scroll = scrollOf(node)
      if (scroll === undefined) {
        return
      }
      const horizontal = own(node).props["horizontal"] === true
      nitro().kit.scrollTo(scroll, horizontal ? end : 0, horizontal ? 0 : end, animated)
    },
    measure: (node) => own(node).view?.getFrameInWindow(),
    // The kit's one command: `flashScrollIndicators`, which UIKit has as it is.
    command: (node, name) => {
      const scroll = scrollOf(node)
      if (name === "flashScrollIndicators" && scroll !== undefined) {
        nitro().kit.flashScrollIndicators(scroll)
      }
    },
    // The kit sends `focus`, to move VoiceOver to the view.
    accessibilityEvent: (node, type) => {
      const view = own(node).view
      if (type === "focus" && view !== undefined) {
        nitro().kit.focusAccessibility(view)
      }
    },
  }

  return { host, root, operations, easeLayouts: commits.easeLayouts }
}
