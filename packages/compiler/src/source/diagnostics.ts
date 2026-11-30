/** Every problem the compiler reports in an authored file, by code. */
export const diagnostics = {
  EUI100: "A feature file is not written the way the compiler reads it",
  EUI101: "A file does not import what its role in the feature needs",
  EUI102: "An action has a name that Effect UI reserves",
  EUI103: "The view is not a named export",
  EUI104: "A module option does not name an import from this feature",
} as const

/** A compiler diagnostic, or one of TypeScript's own syntax errors. */
export type DiagnosticCode = keyof typeof diagnostics | `TS${number}`
