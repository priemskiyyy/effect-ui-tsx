// The landing page's code window: dark in both schemes, with its dots, its file name, line numbers
// and its syntax colors. Long lines scroll sideways.
import { elevation } from "./elevation.ts"
import { highlight } from "./highlight.ts"
import { code, radius } from "./theme.ts"

const line = { fontSize: 12, lineHeight: 21 } as const

/** A source file, highlighted, in the page's dark window. */
export const CodeWindow = (props: {
  file: string
  source: string
  mono: string
  testID?: string
}) => (
  <view
    testID={props.testID}
    style={{
      borderRadius: radius.window,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: code.border,
      backgroundColor: code.bg,
      boxShadow: elevation.code(),
      overflow: "hidden",
    }}
  >
    <view
      style={{
        height: 40,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        borderBottomWidth: 1,
        borderColor: code.rule,
      }}
    >
      <view style={{ flexDirection: "row", gap: 7 }}>
        {[0, 1, 2].map((dot) => (
          <view
            key={dot}
            style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: code.dot }}
          />
        ))}
      </view>
      <text style={{ fontFamily: props.mono, fontSize: 12, color: code.chrome }}>{props.file}</text>
    </view>
    <scroll horizontal contentContainerStyle={{ paddingVertical: 14, paddingRight: 20 }}>
      <view>
        {props.source.split("\n").map((source, index) => (
          <view key={index} style={{ flexDirection: "row" }}>
            <text
              style={{
                ...line,
                width: 38,
                paddingRight: 14,
                textAlign: "right",
                color: code.gutter,
              }}
            >
              {index + 1}
            </text>
            <text style={{ ...line, fontFamily: props.mono, color: code.fg }}>
              {highlight(source).map((token) =>
                token.kind === undefined ? (
                  token.text
                ) : (
                  <text style={{ color: code[token.kind] }}>{token.text}</text>
                ),
              )}
              {source === "" ? " " : null}
            </text>
          </view>
        ))}
      </view>
    </scroll>
  </view>
)
