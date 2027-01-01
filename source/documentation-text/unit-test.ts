import { describe, expect, test } from "vitest";
import type { Documentation } from "@sharadox/library-build-web-library/documentation-read/type";
import {
  documentationExportText,
  documentationModuleText,
  documentationText,
} from "@sharadox/library-build-web-library/documentation-text";

const GREET = {
  name: "greet",
  kind: "function",
  import: "@example/greeting/greeting",
  signatures: ["greet(properties: GreetingOptions): string"],
  summary: "A greeting for someone.",
  examples: ['greet({ name: "Ada" }); // "Hello, Ada"'],
  members: [],
  deprecated: null,
} as const;

const OPTIONS = {
  name: "GreetingOptions",
  kind: "interface",
  import: "@example/greeting/greeting/type",
  signatures: ["interface GreetingOptions"],
  summary: "",
  examples: [],
  members: [
    { name: "name", type: "string", optional: false, summary: "Who is greeted.", default: "" },
    { name: "loud", type: "boolean", optional: true, summary: "", default: "false" },
  ],
  deprecated: "Use `SpokenGreetingOptions`.",
} as const;

const DOCUMENTATION: Documentation = {
  name: "@example/greeting",
  description: "Says hello.",
  homepage: "https://example.com/documentation/greeting",
  guide: "Call `greet`.",
  install: "pnpm add -D @example/greeting",
  modules: [{ name: "greeting", summary: "Greetings.", exports: [GREET, OPTIONS] }],
};

describe("documentationExportText", () => {
  test("writes an export as Markdown: its name and kind, signature, summary, members and examples", () => {
    expect(documentationExportText(GREET, 4)).toBe(
      [
        "#### `greet` (function)",
        "",
        "```ts",
        "greet(properties: GreetingOptions): string",
        "```",
        "",
        "A greeting for someone.",
        "",
        "```tsx",
        'greet({ name: "Ada" }); // "Hello, Ada"',
        "```",
      ].join("\n"),
    );
    expect(documentationExportText(OPTIONS, 3)).toBe(
      [
        "### `GreetingOptions` (interface)",
        "",
        "```ts",
        "interface GreetingOptions",
        "```",
        "",
        "Deprecated: Use `SpokenGreetingOptions`.",
        "",
        "- `name: string`: Who is greeted.",
        "- `loud?: boolean` (default `false`)",
      ].join("\n"),
    );
  });
});

describe("documentationModuleText", () => {
  test("writes a module: its import, summary and every export under it", () => {
    const text = documentationModuleText(DOCUMENTATION.modules[0]!, "@example/greeting", 3);
    expect(text.startsWith("### `@example/greeting/greeting`\n\nGreetings.\n\n#### `greet` (function)")).toBe(true);
    expect(text).toContain("\n\n#### `GreetingOptions` (interface)");
  });

  test("leaves out an empty summary", () => {
    const text = documentationModuleText({ ...DOCUMENTATION.modules[0]!, summary: "" }, "@example/greeting", 2);
    expect(text.startsWith("## `@example/greeting/greeting`\n\n### `greet` (function)")).toBe(true);
  });
});

describe("documentationText", () => {
  test("writes the package's llms.txt: title, description, where to read more, guide, install and an API index", () => {
    const text = documentationText(DOCUMENTATION);
    expect(text).toBe(
      [
        "# @example/greeting",
        "",
        "> Says hello.",
        "",
        "Full documentation: https://example.com/documentation/greeting",
        "",
        "Call `greet`.",
        "",
        "## Install",
        "",
        "```sh",
        "pnpm add -D @example/greeting",
        "```",
        "",
        "## API",
        "",
        "Each export in a line: its signature and the first sentence of its JSDoc. Its properties, examples and the rest of its words: https://example.com/documentation/greeting.",
        "",
        "### `@example/greeting/greeting`",
        "",
        "Greetings.",
        "",
        "- `greet(properties: GreetingOptions): string`: A greeting for someone.",
        "- `interface GreetingOptions` (deprecated: Use `SpokenGreetingOptions`.)",
        "",
      ].join("\n"),
    );
  });

  test("keeps only the first sentence of a summary, on one line, and points at the JSDoc without a homepage", () => {
    const module = {
      name: "long",
      summary: "The long module. It has more.",
      exports: [
        { ...GREET, summary: "First, with `a.b`\nin it. Then a second.", signatures: ["a()", "b()"] },
        { ...GREET, summary: "Words without a full stop", signatures: ["c()"] },
      ],
    };
    const text = documentationText({ ...DOCUMENTATION, homepage: "", modules: [module] });
    expect(text).toContain("Its properties, examples and the rest of its words: its JSDoc.\n");
    expect(text).toContain(
      "### `@example/greeting/long`\n\nThe long module.\n\n- `a()`, `b()`: First, with `a.b` in it.\n",
    );
  });

  test("leaves out what a package doesn't have: description, homepage, guide, modules", () => {
    expect(documentationText({ ...DOCUMENTATION, description: "", homepage: "", guide: "", modules: [] })).toBe(
      ["# @example/greeting", "", "## Install", "", "```sh", "pnpm add -D @example/greeting", "```", ""].join("\n"),
    );
  });
});
