/** The identifiers translated code adds to a file. */
export interface Names {
  /** The namespace the element functions are imported as. */
  readonly jsx: string
  /** Where markup is written: a view's context parameter, or the file's loose context. */
  readonly context: string
  /** The props parameter added to a view that declared none. */
  readonly props: string
}

// Each name starts with an underscore, so TypeScript does not report an added parameter as unused.
const unused = (text: string, base: string) => {
  let name = base
  for (let index = 1; text.includes(name); index++) {
    name = `${base}${index}`
  }
  return name
}

/** Names that the source text does not use anywhere, so they cannot collide with its own. */
export function namesFor(text: string): Names {
  return {
    jsx: unused(text, "__jsx"),
    context: unused(text, "__context"),
    props: unused(text, "__props"),
  }
}
