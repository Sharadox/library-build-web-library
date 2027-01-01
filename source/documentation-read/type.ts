/** What an export is, as its documentation names it: a React component is a function named in PascalCase. */
export type DocumentationKind =
  "component" | "function" | "constant" | "type" | "interface" | "class" | "enum" | "other";

/** One property of an interface or object type, or one parameter. */
export interface DocumentationMember {
  name: string;
  /** Its type, as written (long types cut, `…` at the end). */
  type: string;
  /** Whether it may be left out. */
  optional: boolean;
  /** Its JSDoc, as Markdown; empty when it has none. */
  summary: string;
  /** Its `@defaultValue` (or `@default`); empty when it has none. */
  default: string;
}

/** One export of a module, read from its JSDoc and its types. */
export interface DocumentationExport {
  name: string;
  kind: DocumentationKind;
  /** The specifier it is imported from (`@sharadox/icon-web-library/icon`, `…/icon/type` for types). */
  import: string;
  /** How it is called or what it holds: one line per signature (`greet(options: GreetingOptions): string`). */
  signatures: readonly string[];
  /** Its JSDoc's summary, as Markdown; empty when it has none. */
  summary: string;
  /** Its `@example` blocks' code, without their fences. */
  examples: readonly string[];
  /** An interface's or object type's properties, in source order. */
  members: readonly DocumentationMember[];
  /** Its `@deprecated` note (`true` with no words reads as an empty note); `null` when it is not deprecated. */
  deprecated: string | null;
}

/** One module of a package: a folder of `source/` with its `index.ts(x)` and `type.ts`. */
export interface DocumentationModule {
  /** Its path under `source/` (`icon`, `component/button`): the part of the import after the package's name. */
  name: string;
  /** The module's own comment (`@packageDocumentation` or `@module`), as Markdown; empty when it has none. */
  summary: string;
  exports: readonly DocumentationExport[];
}

/**
 * A package's whole documentation, read from its `package.json`, its guide (`source/documentation/index.md`) and the
 * JSDoc of every module: what `documentation.json` holds, and what its `llms.txt`, README and documentation pages are
 * written from.
 */
export interface Documentation {
  /** The package's name (`@sharadox/icon-web-library`). */
  name: string;
  /** Its `package.json` description. */
  description: string;
  /** Its `package.json` homepage: where its full documentation is read; empty when it has none. */
  homepage: string;
  /** Its guide, `source/documentation/index.md`: what no single export says (concepts, setup); empty when none. */
  guide: string;
  /** The command that installs it: `pnpm add`, with `-D` for a package with a command (a build tool). */
  install: string;
  /** Its modules, in alphabetical order. */
  modules: readonly DocumentationModule[];
}

/** Where `documentationRead` reads. */
export interface DocumentationReadOptions {
  /** The package's folder. */
  root: string;
}
