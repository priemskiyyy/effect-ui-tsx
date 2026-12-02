import * as Native from "@effect/ui-native/Native"
import type * as Renderer from "@effect/ui/Renderer"
import type * as Context from "effect/Context"
import { commitNode, setAnimation, setNamed } from "./animate.ts"
import { applyNode, isPressable, type Insets } from "./apply.ts"
import { fire, gestureKey, gesturesFor, optionOf, type GestureHost } from "./gestures.ts"
import { nameNode, unnameNode, type Show } from "./named.ts"
import { attach, detach, isElement, link, NitroNode, unlink, type Element } from "./node.ts"
import {
  Application,
  Curve,
  hostKit,
  layoutApi,
  layoutNode,
  RichText,
  ScrollView,
  ScrollViewContent,
  type TextInput,
  type ViewController,
} from "./nitro.ts"
import { panAxisOf } from "./traits.ts"

// Effect UI's Renderer.Host on NitroUI: the renderer creates, sets and moves nodes, and at the end
// of each flush calls `commit`, which sets the changed nodes' views, solves the layout of the
// whole tree once with NitroUI's layout engine, and reports new frames to `layout` handlers.

export interface NitroHost {
  readonly host: Renderer.Host<NitroNode>
  readonly root: NitroNode
  readonly operations: Context.Service.Shape<typeof Native.Host>
  /** Lays the tree out again, once, at the end of the current task. */
  readonly requestLayout: () => void
  /** Animates the layouts of the next moment over `seconds`, as the keyboard slides. */
  readonly animateLayout: (seconds: number) => void
}

const warned = new Set<string>()

export function makeNitroHost(controller: ViewController): NitroHost {
  const rootView = controller.view
  const root = new NitroNode("#root")
  root.view = rootView
  // Nodes whose props, text or press state changed since the last commit.
  const dirty = new Set<NitroNode>()
  // Nodes whose handlers changed, and so maybe their gesture recognizers.
  const rewired = new Set<NitroNode>()
  const safeAreas = new Set<NitroNode>()
  const measured = new Map<NitroNode, string>()
  const disposed = new WeakSet<NitroNode>()

  const insets = (): Insets => rootView.safeAreaInsets

  // A change to a text redraws its label, and the label of a control around it that reads its
  // texts as its own.
  const markText = (node: NitroNode) => {
    const textRoot = node.textRoot
    if (textRoot === undefined) {
      return
    }
    dirty.add(textRoot)
    for (let around = textRoot.parent; around !== undefined; around = around.parent) {
      if (isPressable(around) || around.props["accessible"] === true) {
        dirty.add(around)
      }
    }
  }

  // The names `Animation.named` gave, and how `Animation.set` shows a style on each node.
  const shows = new WeakMap<NitroNode, Show>()
  const rename = (node: NitroNode, name: unknown) => {
    const show = shows.get(node)
    if (node.name !== undefined && show !== undefined) {
      unnameNode(node.name, show)
    }
    node.name = typeof name === "string" ? name : undefined
    if (node.name === undefined) {
      return
    }
    const next: Show = (style, transition) => {
      if (!disposed.has(node)) {
        setNamed(node, insets(), style, transition)
      }
    }
    shows.set(node, next)
    nameNode(node.name, next)
  }

  const gestureHost: GestureHost = {
    root: rootView,
    setPressed(node, pressed) {
      if (node.pressed === pressed || node.view === undefined || disposed.has(node)) {
        return
      }
      node.pressed = pressed
      // The press style eases in quickly and out slowly, as a native button's highlight does.
      const view = node.view
      view
        .animate(pressed ? 0.09 : 0.24, Curve.EaseOut, () =>
          applyNode(node, insets(), node.animated),
        )
        .startAnimation()
      requestLayout()
    },
  }

  // A layout the keyboard asked for eases into place over the keyboard's slide, for a moment.
  let eased: { readonly seconds: number; readonly until: number } | undefined
  const animateLayout = (seconds: number) => {
    eased = { seconds, until: Date.now() + 300 }
  }

  const layout = () => {
    const frame = rootView.getFrame()
    const api = layoutApi()
    const node = layoutNode(rootView)
    api.NLSolve(node, frame.width, frame.height)
    const ease = eased !== undefined && Date.now() < eased.until ? eased : undefined
    if (ease === undefined) {
      api.NLApplyLayout(node)
    }
    if (ease !== undefined) {
      rootView.animate(ease.seconds, Curve.EaseOut, () => api.NLApplyLayout(node)).startAnimation()
    }
    for (const [node, last] of measured) {
      const view = node.view
      if (view === undefined || disposed.has(node)) {
        continue
      }
      const { x, y, width, height } = view.getFrame()
      const key = `${x},${y},${width},${height}`
      if (key !== last) {
        measured.set(node, key)
        fire(node, "layout", { layout: { x, y, width, height } })
      }
    }
  }

  let layoutPending = false
  const requestLayout = () => {
    if (layoutPending) {
      return
    }
    layoutPending = true
    queueMicrotask(() => {
      layoutPending = false
      layout()
    })
  }

  const commit = () => {
    for (const node of rewired) {
      const view = node.view
      if (view === undefined) {
        continue
      }
      rewired.delete(node)
      const key = gestureKey(node)
      if (key === node.gestures) {
        continue
      }
      node.gestures = key
      const gestures = gesturesFor(node, gestureHost)
      // NitroUI's recognizers, which its own bindings made.
      view.setGestureRecognizers((gestures.length === 0 ? undefined : gestures) as never)
      // A pan with an axis leaves a drag across it to the scroll view around it.
      if (key.includes("pan")) {
        hostKit().setPanAxis(view, panAxisOf(optionOf(node, "pan", "axis")))
      }
      // A label takes no touches unless it handles them.
      if (node.tag === "text") {
        view.isUserInteractionEnabled = gestures.length > 0
      }
      // Whether it is pressable changes what it is to VoiceOver and UI tests.
      dirty.add(node)
    }
    for (const node of dirty) {
      if (!disposed.has(node)) {
        commitNode(node, insets())
      }
    }
    dirty.clear()
    layout()
  }

  const create = (tag: Element, props: Readonly<Record<string, unknown>>): NitroNode => {
    const node = new NitroNode(tag, props)
    if (tag === "view" || tag === "safeArea") {
      node.view = Application.createView()
    }
    if (tag === "safeArea") {
      safeAreas.add(node)
    }
    if (tag === "scroll") {
      const scroll = new ScrollView()
      const content = new ScrollViewContent()
      scroll.appendChild(content)
      layoutApi().NLAppendChild(layoutNode(scroll), layoutNode(content))
      node.view = scroll
      node.content = content
    }
    if (tag === "input") {
      const input = Application.createTextInput(props["multiline"] === true)
      node.view = input
      const typed = input.addOnTextChangedListener((change) => onInput(node, input, change.text))
      const resized = input.addOnLayoutInvalidatedListener(requestLayout)
      // Focus, blur and the return key, which NitroUI's input doesn't report, from HostKit.
      hostKit().setInputListener(input, (event) => {
        if (!disposed.has(node)) {
          fire(node, event, event === "submit" ? { value: input.text } : {})
        }
      })
      node.cleanups.push(
        () => typed.remove(),
        () => resized.remove(),
        () => hostKit().setInputListener(input, undefined),
      )
    }
    dirty.add(node)
    return node
  }

  // An edit the user made. A controlled input that its Model didn't follow goes back to the
  // Model's value once the event has run.
  const onInput = (node: NitroNode, input: TextInput, text: string) => {
    if (node.muted) {
      return
    }
    fire(node, "input", { value: text })
    if (node.value === undefined) {
      return
    }
    setTimeout(() => {
      if (!disposed.has(node) && node.value !== undefined && input.text !== node.value) {
        node.muted = true
        input.setText(node.value)
        node.muted = false
      }
    }, 0)
  }

  const dispose = (node: NitroNode) => {
    for (const each of node.subtree()) {
      disposed.add(each)
      each.view?.setGestureRecognizers(undefined)
      for (const cleanup of each.cleanups) {
        cleanup()
      }
      each.cleanups = []
      rename(each, undefined)
      safeAreas.delete(each)
      measured.delete(each)
      dirty.delete(each)
      rewired.delete(each)
    }
  }

  // Takes a node out of its parent, keeping it to be put back elsewhere.
  const takeOut = (node: NitroNode) => {
    const parent = node.parent
    if (parent === undefined) {
      return
    }
    // Inside a text, a node is part of the label and has no view of its own there.
    const container = parent.container
    if (parent.textRoot === undefined && container !== undefined) {
      detach(container, node)
    }
    markText(parent)
    unlink(node)
  }

  const host: Renderer.Host<NitroNode> = {
    elements: [Native.name],
    controlled: new Set(["value"]),
    runsMounts: true,
    createElement(tag, props) {
      if (isElement(tag)) {
        return create(tag, props)
      }
      // Elements NitroUI has no view for yet, such as a switch, draw as plain views.
      if (!warned.has(tag)) {
        warned.add(tag)
        console.warn(`effect-ui-tsx on NitroUI: <${tag}> has no NitroUI view yet; drawn as a view`)
      }
      return create("view", props)
    },
    createText(text) {
      const node = new NitroNode("#text")
      node.text = text
      return node
    },
    setText(node, text) {
      node.text = text
      markText(node)
    },
    setAttr(node, name, value) {
      host.setProp(node, name, value)
    },
    setProp(node, name, value) {
      if (name === "value") {
        node.value = typeof value === "string" ? value : undefined
      }
      if (name === "animation") {
        setAnimation(node, value)
      }
      if (name === "animationName") {
        rename(node, value)
      }
      if (value === undefined) {
        delete node.props[name]
      }
      if (value !== undefined) {
        node.props[name] = value
      }
      dirty.add(node)
      markText(node)
    },
    insertBefore(parent, node, ref) {
      if (node.parent !== undefined) {
        takeOut(node)
      }
      link(parent, node, ref)
      // A string, or a text inside a text, is part of its text's label and has no view.
      if (parent.textRoot !== undefined) {
        markText(parent)
        return
      }
      if (node.tag === "text" && node.view === undefined) {
        node.view = new RichText()
        dirty.add(node)
        rewired.add(node)
      }
      const container = parent.container
      if (container !== undefined) {
        attach(container, node, node.next)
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
      rewired.add(node)
      if (handlers["layout"] !== undefined && !measured.has(node)) {
        measured.set(node, "")
      }
      if (handlers["layout"] === undefined) {
        measured.delete(node)
      }
    },
    commit,
  }

  controller.addOnSizeChangedListener(requestLayout)
  controller.addOnSafeAreaInsetsChangedListener(() => {
    for (const node of safeAreas) {
      dirty.add(node)
    }
    commit()
  })

  const inputOf = (node: unknown): TextInput | undefined => {
    const nitro = node as NitroNode
    return nitro.tag === "input" ? (nitro.view as TextInput) : undefined
  }

  const operations: Context.Service.Shape<typeof Native.Host> = {
    focus(node) {
      inputOf(node)?.focus()
    },
    blur(node) {
      inputOf(node)?.blur()
    },
    // NitroUI's scroll views don't expose their offset yet.
    scrollTo() {},
    scrollToEnd() {},
    measure(node) {
      const view = (node as unknown as NitroNode).view
      return view === undefined ? undefined : view.getFrameInWindow()
    },
    command() {},
    accessibilityEvent() {},
  }

  return {
    host,
    root,
    operations,
    requestLayout,
    animateLayout,
  }
}
