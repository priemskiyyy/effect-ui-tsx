import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { createInterface } from "node:readline"
import test from "node:test"
import ts from "typescript"
import { checkProject, translate } from "../packages/check/dist/index.js"
import { assertUnreachable } from "../packages/typescript-plugin/dist/exhaustive/assertUnreachable.js"
import { written } from "../packages/typescript-plugin/dist/diagnostics/diagnostics.js"
import { unqualified } from "../packages/typescript-plugin/dist/display/display.js"
import { WrittenFormatting } from "../packages/typescript-plugin/dist/formatting/formatting.js"
import {
  CheckedCode,
  checkedCodeOf,
  checkedLanguage,
  languageId,
} from "../packages/typescript-plugin/dist/language/language.js"
import { usesEffectUiTsx } from "../packages/typescript-plugin/dist/project/project.js"
import { checkedService } from "../packages/typescript-plugin/dist/service/service.js"
import { pluginPack, stageExtension } from "../scripts/vscode-extension/stage.ts"

const jsx = { jsxImportSource: "effect-ui-tsx" }
const language = checkedLanguage(ts, () => jsx)
const view = 'import { component } from "effect-ui-tsx"\nconst a = <p title="x">{b}</p>'
const snapshot = (text: string) => ts.ScriptSnapshot.fromString(text)
const checkedCode = (fileName: string, text: string) => {
  const code = language.createVirtualCode?.(fileName, languageId, snapshot(text), {
    getAssociatedScript: () => undefined,
  })
  assert.ok(code instanceof CheckedCode)
  return code
}

test("the project's own files are read translated, any other as it is", () => {
  assert.equal(language.getLanguageId("/a/view.tsx"), languageId)
  assert.equal(language.getLanguageId("/a/model.ts"), languageId)
  assert.equal(language.getLanguageId("/a/lib.d.ts"), undefined)
  assert.equal(language.getLanguageId("/a/node_modules/x/index.ts"), undefined)
  const create = (fileName: string, text: string, id = languageId) =>
    language.createVirtualCode?.(fileName, id, snapshot(text), {
      getAssociatedScript: () => undefined,
    })
  assert.equal(create("/a/view.tsx", view, "typescriptreact"), undefined)
  // A file with nothing to translate, or that does not parse while it is edited, is its own
  // translation, with every feature, formatting too.
  for (const [fileName, text] of [
    ["/a/model.ts", 'import { Effect } from "effect"'],
    ["/a/view.tsx", "const a = <p"],
  ]) {
    const code = create(fileName, text)
    assert.ok(code instanceof CheckedCode)
    assert.equal(code.snapshot.getText(0, code.snapshot.getLength()), text)
    assert.deepEqual(
      code.mappings.map(({ sourceOffsets, generatedOffsets, lengths, data }) => [
        sourceOffsets,
        generatedOffsets,
        lengths,
        data.format,
      ]),
      [[[0], [0], [text.length], true]],
    )
  }
})

test("a translated file is checked as its translation, with the editor's features in copied text", () => {
  const code = checkedCode("/a/view.tsx", view)
  const translation = translate("/a/view.tsx", view, jsx)
  assert.equal(code.text, view)
  assert.equal(code.snapshot.getText(0, code.snapshot.getLength()), translation.code)
  assert.equal(code.snapshot.getChangeRange(code.snapshot), undefined)
  assert.equal(code.languageId, "typescriptreact")
  const copies = translation.mappings.filter((mapping) => mapping._tag === "Copy")
  assert.ok(copies.length < translation.mappings.length, "written code maps too")
  assert.deepEqual(
    code.mappings.map((mapping) => [
      mapping.sourceOffsets,
      mapping.generatedOffsets,
      mapping.lengths,
    ]),
    copies.map((copy) => [[copy.sourceStart], [copy.generatedStart], [copy.length]]),
  )
  assert.ok(code.mappings.every((mapping) => mapping.data.semantic && !mapping.data.format))
  assert.deepEqual(language.typescript.getServiceScript(code), {
    code,
    extension: ".tsx",
    scriptKind: ts.ScriptKind.TSX,
  })
  const model = checkedCode("/a/model.mts", 'import { component } from "effect-ui-tsx"')
  assert.equal(model.languageId, "typescript")
  assert.deepEqual(language.typescript.getServiceScript(model), {
    code: model,
    extension: ".mts",
    scriptKind: ts.ScriptKind.TS,
  })
  const foreign = { id: "x", languageId: "css", snapshot: snapshot(""), mappings: [] }
  assert.equal(language.typescript.getServiceScript(foreign), undefined)
  assert.equal(checkedCodeOf(code), code)
  assert.equal(checkedCodeOf(foreign), undefined)
  assert.equal(checkedCodeOf(undefined), undefined)
})

test("a diagnostic is moved to where it was written, as effect-ui-tsx-check moves it", () => {
  const code = checkedCode("/a/view.tsx", view)
  const { mappings } = code.translation
  // What TypeScript checks is the file blanked, followed by its translation.
  const at = (position: number) => code.text.length + position
  const file = { fileName: "/a/view.tsx" } as ts.SourceFile
  const other = { fileName: "/a/other.ts" } as ts.SourceFile
  const checked = (fileName: string) => (fileName === file.fileName ? code : undefined)
  const diagnostic = (start: number | undefined, length = 1, on = file): ts.Diagnostic => ({
    file: on,
    start,
    length,
    category: ts.DiagnosticCategory.Error,
    code: 2322,
    messageText: "",
  })
  const translated = code.translation.code
  // `b` was copied, `__jsx.el` was written for <p>, and the import at the end came from nowhere.
  const b = translated.indexOf("b)")
  const call = translated.indexOf("__jsx.el")
  const added = translated.lastIndexOf("import")
  assert.ok(mappings.length > 0)
  const moved = (start: number) => written(diagnostic(at(start)), checked)
  assert.deepEqual([moved(b).start, moved(b).length], [view.indexOf("{b}") + 1, 1])
  assert.deepEqual([moved(call).start, moved(call).length], [view.indexOf("<p") + 1, 1])
  assert.deepEqual([moved(added).start, moved(added).length], [0, 0])
  // One without a length is a position.
  const point = written({ ...diagnostic(at(b)), length: undefined }, checked)
  assert.deepEqual([point.start, point.length], [view.indexOf("{b}") + 1, 0])
  // A diagnostic elsewhere, or without a position, stays as it is.
  const elsewhere = diagnostic(3, 1, other)
  assert.equal(written(elsewhere, checked), elsewhere)
  const whole = diagnostic(undefined)
  assert.equal(written(whole, checked), whole)
  const global = { ...diagnostic(0), file: undefined }
  assert.equal(written(global, checked), global)
  // Related locations are moved by their own file's translation.
  const related = written(
    { ...diagnostic(at(b)), relatedInformation: [diagnostic(at(call)), elsewhere] },
    checked,
  )
  assert.deepEqual(
    related.relatedInformation?.map((info) => [info.file?.fileName, info.start]),
    [
      [file.fileName, view.indexOf("<p") + 1],
      [other.fileName, 3],
    ],
  )
})

test("only a translated file's diagnostics are moved, and only suggestions about copied text kept", () => {
  const code = checkedCode("/a/view.tsx", view)
  const file = { fileName: "/a/view.tsx" } as ts.SourceFile
  const model = checkedCode("/a/model.ts", 'import { Effect } from "effect"')
  const checked = (fileName: string) =>
    [code, model].find((candidate) => candidate.fileName === fileName)
  const translated = code.translation.code
  const at = (needle: string): ts.DiagnosticWithLocation => ({
    file,
    start: code.text.length + translated.indexOf(needle),
    length: 1,
    category: ts.DiagnosticCategory.Suggestion,
    code: 6133,
    messageText: needle,
  })
  const own = [at("b)")]
  // The raw service reports on translations, and Volar's maps everything else.
  const raw = {
    getSyntacticDiagnostics: () => own,
    getSemanticDiagnostics: () => own,
    getSuggestionDiagnostics: () => [at("b)"), at("__jsx.el")],
  } as unknown as ts.LanguageService
  const volar = {
    getSyntacticDiagnostics: () => [],
    getSemanticDiagnostics: () => [],
    getSuggestionDiagnostics: () => [],
    getDefinitionAtPosition: () => undefined,
  } as unknown as ts.LanguageService
  const service = checkedService(volar, raw, checked, new WrittenFormatting(ts))
  const starts = (diagnostics: ReadonlyArray<ts.Diagnostic>) =>
    diagnostics.map((diagnostic) => diagnostic.start)
  const b = view.indexOf("{b}") + 1
  assert.deepEqual(starts(service.getSyntacticDiagnostics(file.fileName)), [b])
  assert.deepEqual(starts(service.getSemanticDiagnostics(file.fileName)), [b])
  assert.deepEqual(starts(service.getSuggestionDiagnostics(file.fileName)), [b])
  assert.deepEqual(service.getSyntacticDiagnostics("/a/other.ts"), [])
  assert.deepEqual(service.getSemanticDiagnostics("/a/other.ts"), [])
  assert.deepEqual(service.getSuggestionDiagnostics("/a/other.ts"), [])
  assert.equal(service.getDefinitionAtPosition, volar.getDefinitionAtPosition)
})

test("hover and completion details show a type without the translation's namespace", () => {
  const code = checkedCode("/a/view.tsx", view)
  const model = checkedCode("/a/model.ts", 'import { Effect } from "effect"')
  assert.equal(code.translation.namespace, "__jsx")
  assert.equal(model.translation.namespace, undefined)
  const checked = (fileName: string) =>
    [code, model].find((candidate) => candidate.fileName === fileName)
  const part = (text: string, kind = "text"): ts.SymbolDisplayPart => ({ text, kind })
  // TypeScript writes a qualified name in parts, or, in a type it prints, as one piece of text.
  const shown = [
    part("(property) "),
    part("onClick", "propertyName"),
    part(": "),
    part("__jsx", "aliasName"),
    part(".", "punctuation"),
    part("ActionMessage", "interfaceName"),
    part(" | __jsx.Node<never>"),
  ]
  const span = { start: 0, length: 1 }
  const kind = ts.ScriptElementKind.memberVariableElement
  let info: ts.QuickInfo | undefined = {
    kind,
    kindModifiers: "",
    textSpan: span,
    displayParts: shown,
  }
  let details: ts.CompletionEntryDetails | undefined = {
    name: "onClick",
    kind,
    kindModifiers: "",
    displayParts: shown,
  }
  const volar = {
    getQuickInfoAtPosition: () => info,
    getCompletionEntryDetails: () => details,
  } as unknown as ts.LanguageService
  const service = checkedService(volar, volar, checked, new WrittenFormatting(ts))
  const text = (parts: ReadonlyArray<ts.SymbolDisplayPart> | undefined) =>
    parts?.map((each) => each.text).join("")
  const hover = (fileName: string) => service.getQuickInfoAtPosition(fileName, 0)
  const entry = (fileName: string) =>
    service.getCompletionEntryDetails(
      fileName,
      0,
      "onClick",
      undefined,
      undefined,
      undefined,
      undefined,
    )
  const written = "(property) onClick: ActionMessage | Node<never>"
  assert.equal(text(hover("/a/view.tsx")?.displayParts), written)
  assert.equal(text(entry("/a/view.tsx")?.displayParts), written)
  // A file the translation added no namespace to, and one the plugin does not read, show it as is.
  assert.equal(hover("/a/model.ts"), info)
  assert.equal(hover("/a/other.ts"), info)
  assert.equal(entry("/a/model.ts"), details)
  // Nothing shown stays nothing.
  info = { kind, kindModifiers: "", textSpan: span }
  assert.equal(hover("/a/view.tsx"), info)
  info = undefined
  details = undefined
  assert.equal(hover("/a/view.tsx"), undefined)
  assert.equal(entry("/a/view.tsx"), undefined)
  // A dot that qualifies nothing of the translation's stays.
  assert.equal(text(unqualified([part("a"), part("."), part("b")], "__jsx")), "a.b")
})

test("a translated file is formatted as it was written, and any other by the service", () => {
  const messy = 'import { component } from "effect-ui-tsx"\nconst  a = <p   title="x">{ b }</p>'
  const code = checkedCode("/a/view.tsx", messy)
  const model = checkedCode("/a/model.ts", "const  b = 1")
  const checked = (fileName: string) =>
    [code, model].find((candidate) => candidate.fileName === fileName)
  const formatted: ts.TextChange[] = [{ span: { start: 0, length: 0 }, newText: "volar" }]
  const volar = {
    getFormattingEditsForDocument: () => formatted,
    getFormattingEditsForRange: () => formatted,
    getFormattingEditsAfterKeystroke: () => formatted,
  } as unknown as ts.LanguageService
  const formatting = new WrittenFormatting(ts)
  const service = checkedService(volar, volar, checked, formatting)
  const settings = ts.getDefaultFormatCodeSettings()
  const apply = (text: string, edits: ReadonlyArray<ts.TextChange>) =>
    [...edits]
      .sort((a, b) => b.span.start - a.span.start)
      .reduce(
        (result, edit) =>
          result.slice(0, edit.span.start) +
          edit.newText +
          result.slice(edit.span.start + edit.span.length),
        text,
      )
  // TypeScript formats the JSX as written, not the calls the checker reads.
  assert.equal(
    apply(messy, service.getFormattingEditsForDocument(code.fileName, settings)),
    'import { component } from "effect-ui-tsx"\nconst a = <p title="x">{b}</p>',
  )
  const line = messy.indexOf("const")
  assert.equal(
    apply(messy, service.getFormattingEditsForRange(code.fileName, line, messy.length, settings)),
    'import { component } from "effect-ui-tsx"\nconst a = <p title="x">{b}</p>',
  )
  const typed = `${messy};`
  const after = checkedCode("/a/view.tsx", typed)
  const service2 = checkedService(volar, volar, () => after, formatting)
  assert.ok(
    service2.getFormattingEditsAfterKeystroke(after.fileName, typed.length, ";", settings).length >
      0,
  )
  // The formatter reads the files it is given, and nothing else.
  const { host } = formatting
  assert.deepEqual(
    host.getScriptFileNames(),
    [code.fileName, after.fileName].filter((name, index, all) => all.indexOf(name) === index),
  )
  assert.ok(host.fileExists(code.fileName) && !host.fileExists("/a/other.ts"))
  assert.equal(host.readFile(code.fileName), typed)
  assert.equal(host.getCurrentDirectory(), "/")
  assert.equal(host.getDefaultLibFileName({}), "/lib.d.ts")
  // A file read as written, or one the plugin does not read, is the service's to format.
  assert.equal(service.getFormattingEditsForDocument(model.fileName, settings), formatted)
  assert.equal(service.getFormattingEditsForRange("/a/other.ts", 0, 1, settings), formatted)
  assert.equal(service.getFormattingEditsAfterKeystroke("/a/other.ts", 0, ";", settings), formatted)
})

test("the plugin reads a project only if it uses effect-ui-tsx", () => {
  const options = {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
  }
  const project = (directory: string) => ({
    getCurrentDirectory: () => directory,
    getCompilerOptions: () => options,
  })
  assert.ok(usesEffectUiTsx(ts, project(resolve("tests/fixtures/check/mistakes"))))
  const elsewhere = mkdtempSync(join(tmpdir(), "effect-ui-tsx-plugin-"))
  try {
    assert.ok(!usesEffectUiTsx(ts, project(elsewhere)))
  } finally {
    rmSync(elsewhere, { recursive: true })
  }
})

test("a match that reaches its end at run time is a defect", () => {
  assert.throws(() => assertUnreachable("case" as never), /Unreachable/)
})

// A tsserver of the repository's TypeScript, which loads the plugin as an editor's does: from the
// `plugins` of a tsconfig, or, given these arguments, from an extension for every project.
function tsserver(args: ReadonlyArray<string> = []) {
  const server = spawn(
    process.execPath,
    ["node_modules/typescript/lib/tsserver.js", "--disableAutomaticTypingAcquisition", ...args],
    { stdio: ["pipe", "pipe", "inherit"] },
  )
  const pending = new Map<number, (body: unknown) => void>()
  let seq = 0
  createInterface({ input: server.stdout }).on("line", (line) => {
    if (!line.startsWith("{")) {
      return
    }
    const message: ts.server.protocol.Message = JSON.parse(line)
    if (message.type !== "response") {
      return
    }
    const response = message as ts.server.protocol.Response
    pending.get(response.request_seq)?.(response.body)
  })
  const send = (command: string, args?: object) => {
    seq++
    server.stdin.write(JSON.stringify({ seq, type: "request", command, arguments: args }) + "\n")
    return seq
  }
  return {
    request: <Body>(command: string, args: object) =>
      new Promise<Body>((done) =>
        pending.set(send(command, args), done as (body: unknown) => void),
      ),
    // A command that has no response.
    notify: (command: string, args: object) => {
      send(command, args)
    },
    // tsserver exits on its own, which lets Node write the plugin's coverage.
    exit: async () => {
      send("exit")
      await once(server, "close")
    },
  }
}

test("the editor reports each mistake where effect-ui-tsx-check does, and reads the checked types", async () => {
  const project = resolve("tests/fixtures/check/mistakes")
  const file = resolve(project, "mistakes.tsx")
  const server = tsserver()
  try {
    server.notify("open", { file, projectRootPath: project })
    type Diagnostics = ReadonlyArray<ts.server.protocol.Diagnostic>
    const semantic = () => server.request<Diagnostics>("semanticDiagnosticsSync", { file })
    const reported = (diagnostics: Diagnostics) =>
      diagnostics.map(({ code, start, end }) => [
        code,
        start.line,
        start.offset,
        end.line,
        end.offset,
      ])
    const cli = (await checkProject(resolve(project, "tsconfig.json"))).diagnostics.flatMap(
      (diagnostic) => {
        if (!diagnostic.file?.fileName.endsWith("mistakes.tsx") || diagnostic.start === undefined) {
          return []
        }
        const position = (offset: number) => {
          const { line, character } = diagnostic.file!.getLineAndCharacterOfPosition(offset)
          return [line + 1, character + 1]
        }
        const end = diagnostic.start + (diagnostic.length ?? 0)
        return [[diagnostic.code, ...position(diagnostic.start), ...position(end)]]
      },
    )
    assert.equal(cli.length, 4)
    assert.deepEqual(reported(await semantic()), cli)

    // Nothing is suggested about what the checker wrote, such as the props of `() => <Search />`.
    const suggestions = await server.request<Diagnostics>("suggestionDiagnosticsSync", { file })
    assert.ok(
      suggestions.every(({ text }) => !text.includes("__")),
      JSON.stringify(suggestions),
    )

    type QuickInfo = ts.server.protocol.QuickInfoResponseBody
    // Page requires the catalog that Search requires, inferred through its JSX.
    const page = await server.request<QuickInfo>("quickinfo", { file, line: 24, offset: 14 })
    assert.match(page.displayString, /^const Page: Component<"Page", .*SearchCatalog/)
    // A view's action is its own feature's.
    const action = await server.request<QuickInfo>("quickinfo", { file, line: 17, offset: 37 })
    assert.match(action.displayString, /^\(parameter\) action: Actions<\{\s+setText:/)
    // A handler's type names the message as its author knows it, without the translation's
    // namespace, in hover and in completion details alike.
    const handler = await server.request<QuickInfo>("quickinfo", { file, line: 15, offset: 14 })
    assert.match(handler.displayString, /^\(property\) onClick\?: Listener<.*ActionMessage>/s)
    assert.ok(!handler.displayString.includes("__jsx"), handler.displayString)
    const [onClick] = await server.request<
      ReadonlyArray<ts.server.protocol.CompletionEntryDetails>
    >("completionEntryDetails", { file, line: 16, offset: 15, entryNames: ["onClick"] })
    const detail = onClick?.displayParts.map((each) => each.text).join("") ?? ""
    assert.match(detail, /ActionMessage/)
    assert.ok(!detail.includes("__jsx"), detail)
    const definition = await server.request<ReadonlyArray<ts.server.protocol.FileSpan>>(
      "definition",
      { file, line: 27, offset: 18 },
    )
    assert.ok(definition.some((span) => span.file.includes("examples/search/module")))
    const completion = await server.request<ts.server.protocol.CompletionInfo>("completionInfo", {
      file,
      line: 16,
      offset: 15,
    })
    assert.ok(completion.entries.some((entry) => entry.name === "onClick"))

    // A translated file is formatted as it was written, with the editor's settings.
    server.notify("configure", {
      formatOptions: { indentSize: 2, tabSize: 2, convertTabsToSpaces: true },
    })
    server.notify("change", {
      file,
      line: 21,
      offset: 7,
      endLine: 21,
      endOffset: 7,
      insertString: " ",
    })
    const edits = await server.request<ReadonlyArray<ts.server.protocol.CodeEdit>>("format", {
      file,
      line: 1,
      offset: 1,
      endLine: 30,
      endOffset: 1,
    })
    assert.deepEqual(edits, [
      { start: { line: 21, offset: 7 }, end: { line: 21, offset: 9 }, newText: " " },
    ])
    server.notify("change", {
      file,
      line: 21,
      offset: 7,
      endLine: 21,
      endOffset: 8,
      insertString: "",
    })

    // While a view does not parse, it is read as it is, and TypeScript reports where.
    server.notify("change", {
      file,
      line: 18,
      offset: 5,
      endLine: 18,
      endOffset: 5,
      insertString: "<",
    })
    const syntax = await server.request<Diagnostics>("syntacticDiagnosticsSync", { file })
    assert.ok(syntax.length > 0)
    assert.equal(syntax[0]?.start.line, 18)
    server.notify("change", {
      file,
      line: 18,
      offset: 5,
      endLine: 18,
      endOffset: 6,
      insertString: "",
    })
    assert.deepEqual(reported(await semantic()), cli)
  } finally {
    await server.exit()
  }
})

type Diagnostics = ReadonlyArray<ts.server.protocol.Diagnostic>
const codes = (diagnostics: Diagnostics) =>
  diagnostics.map(({ code, start }) => [code, start.line, start.offset])
// The global fixture's one mistake: another feature's action, passed to a handler.
const global = resolve("tests/fixtures/check/global/page.tsx")
const anotherFeaturesAction = [[2322, 12, 13]]

test("an extension's plugin reads each project that uses effect-ui-tsx, and leaves any other", async () => {
  // As VS Code loads a plugin an extension brings: for every project, from where the extension is.
  const server = tsserver([
    "--globalPlugins",
    "@priemskiyyy/effect-ui-tsx-typescript-plugin",
    "--pluginProbeLocations",
    resolve("."),
  ])
  const elsewhere = mkdtempSync(join(tmpdir(), "effect-ui-tsx-plain-"))
  try {
    server.notify("open", { file: global })
    const checked = await server.request<Diagnostics>("semanticDiagnosticsSync", { file: global })
    assert.deepEqual(codes(checked), anotherFeaturesAction)
    writeFileSync(join(elsewhere, "tsconfig.json"), JSON.stringify({ files: ["plain.ts"] }))
    const plain = join(elsewhere, "plain.ts")
    writeFileSync(plain, "export const count: string = 1\n")
    server.notify("open", { file: plain })
    const own = await server.request<Diagnostics>("semanticDiagnosticsSync", { file: plain })
    assert.deepEqual(codes(own), [[2322, 1, 14]])
  } finally {
    await server.exit()
    rmSync(elsewhere, { recursive: true })
  }
})

test("the VS Code extension ships the plugin, bundled, where VS Code's TypeScript loads it", async () => {
  const extension = mkdtempSync(join(tmpdir(), "effect-ui-tsx-vscode-"))
  await stageExtension(extension)
  const server = tsserver(["--globalPlugins", pluginPack, "--pluginProbeLocations", extension])
  try {
    server.notify("open", { file: global })
    const checked = await server.request<Diagnostics>("semanticDiagnosticsSync", { file: global })
    assert.deepEqual(codes(checked), anotherFeaturesAction)
    // A project that also names the plugin in its tsconfig loads two copies, and reads each file once.
    const mistakes = resolve("tests/fixtures/check/mistakes/mistakes.tsx")
    server.notify("open", { file: mistakes })
    const twice = await server.request<Diagnostics>("semanticDiagnosticsSync", { file: mistakes })
    assert.deepEqual(codes(twice), [
      [2322, 15, 13],
      [2561, 16, 13],
      [2339, 17, 24],
      [2379, 30, 16],
    ])
  } finally {
    await server.exit()
    rmSync(extension, { recursive: true })
  }
})
