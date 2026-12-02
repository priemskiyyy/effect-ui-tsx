// NitroUI for tests in Node: what src/nitro.ts exports, made of objects that record each call the
// host makes on them. install.ts makes the host's `../nitro.ts` this module. A method with nothing
// to answer returns undefined; those whose answer the host reads answer as NitroUI would.

/** One call the host made on a native. */
export interface Call {
  readonly on: object
  readonly method: string
  readonly args: ReadonlyArray<unknown>
}

/** Every call since the last `clear`, oldest first. */
export const calls: Array<Call> = []

export const clear = (): void => {
  calls.length = 0
}

/** The calls of `method`, on `on` if given. */
export const callsOf = (method: string, on?: object): ReadonlyArray<Call> =>
  calls.filter((call) => call.method === method && (on === undefined || call.on === on))

/** The arguments of the last call of `method`, on `on` if given. */
export function lastArgs(method: string, on?: object): ReadonlyArray<unknown> {
  const found = callsOf(method, on).at(-1)
  if (found === undefined) {
    throw new Error(`no ${method} call`)
  }
  return found.args
}

const frame = { x: 0, y: 0, width: 390, height: 844 }

// What a method answers, when the host reads the answer.
const answers: Readonly<Record<string, (...args: Array<any>) => unknown>> = {
  getFrame: () => frame,
  getFrameInWindow: () => frame,
  setSwitch: () => ({ width: 51, height: 31 }),
  getAccessibilitySetting: () => false,
  canOpenURL: () => false,
  getAppState: () => "active",
  // UIKit runs an animator's block as it starts.
  animate: (_seconds: number, _curve: number, block: () => void) => animator(block),
  animateSpring: (_seconds: number, _damping: number, block: () => void) => animator(block),
}

/** A native whose own fields are `fields`, and whose every other member is a recorded method. */
export function native<A extends object>(fields: A = {} as A): A & Record<string, any> {
  const proxy: A & Record<string, any> = new Proxy(fields as A & Record<string, any>, {
    get(target, key) {
      if (typeof key === "symbol" || key in target || key === "then" || key === "toJSON") {
        return Reflect.get(target, key)
      }
      return (...args: Array<unknown>) => {
        calls.push({ on: proxy, method: key, args })
        if (/^addOn.*Listener$/.test(key)) {
          return { remove: () => calls.push({ on: proxy, method: `${key}.remove`, args: [] }) }
        }
        return answers[key]?.(...args)
      }
    },
  })
  return proxy
}

function animator(block: () => void) {
  return native({
    startAnimation(delay?: number) {
      calls.push({ on: this, method: "startAnimation", args: [delay] })
      block()
    },
  })
}

const view = (fields: object = {}) =>
  native({ safeAreaInsets: { top: 0, right: 0, bottom: 0, left: 0 }, ...fields })

export const Application = {
  createView: () => view(),
  createTextInput: (multiline: boolean) => view({ multiline, text: "" }),
}

// NitroUI's classes, each made as one of these natives.
export class ScrollView {
  constructor() {
    return view({ scroll: true })
  }
}
export class ScrollViewContent {
  constructor() {
    return view()
  }
}
export class RichText {
  constructor() {
    return view()
  }
}
export class ViewController {
  constructor() {
    return native({ view: view() })
  }
}
export class Window {
  constructor() {
    return native()
  }
}
// NitroUI's loader calls its function for the bytes, and decodes them: here, into a 64 point square.
export class ImageLoader {
  constructor(load: () => Promise<ArrayBuffer>) {
    return native({
      loadImage: async () => {
        await load()
        return { width: 64, height: 64 }
      },
    })
  }
}
export const ImageFactory = native()

export const GestureState = {
  Possible: 0,
  Began: 1,
  Changed: 2,
  Ended: 3,
  Cancelled: 4,
  Failed: 5,
} as const

export const Curve = { Linear: 0, EaseIn: 1, EaseOut: 2, EaseInOut: 3 } as const

export const makeTap = () => native({ kind: "tap" })
export const makeLongPress = () => native({ kind: "hold" })
export const makePan = () => native({ kind: "pan" })
export const makeImageView = () => view({ image: undefined })
export const makeAppearance = () => native()
export const dismissKeyboard = (): void => {}

/** HostKit and the layout engine, as the host reaches them. */
export const kit = native()
export const layout = native()

export const nitro = () => ({ layout, kit })
export const layoutNode = (view: object) => view
