import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { documentationRead } from "@sharadox/library-build-web-library/documentation-read";

const fixture = fileURLToPath(new URL("./test-fixture/library/", import.meta.url));
const modules = fileURLToPath(new URL("../../node_modules", import.meta.url));

/** A copy of the fixture library in a temporary folder, sharing this repository's node_modules. */
const copyDocumentationFixture = () => {
  const root = mkdtempSync(join(tmpdir(), "documentation-read-"));
  cpSync(fixture, root, { recursive: true });
  symlinkSync(modules, join(root, "node_modules"), "dir");
  return root;
};

describe("documentationRead", () => {
  test("reads the package, its guide and every module's exports from their JSDoc", async () => {
    const documentation = await documentationRead({ root: copyDocumentationFixture() });
    expect(documentation).toMatchObject({
      name: "@example/greeting-library",
      description: "Says hello.",
      homepage: "https://example.com/documentation/greeting-library",
      guide: "Greetings for every occasion. Configure nothing: call `greet`.",
      install: "pnpm add @example/greeting-library",
    });
    expect(documentation.modules.map((module) => module.name)).toEqual(["content/phrase", "greeting"]);
    const greeting = documentation.modules[1]!;
    expect(greeting.exports.map((item) => [item.name, item.kind, item.import])).toEqual([
      ["greet", "function", "@example/greeting-library/greeting"],
      ["Greeting", "component", "@example/greeting-library/greeting"],
      ["hello", "function", "@example/greeting-library/greeting"],
      ["LETTERS", "constant", "@example/greeting-library/greeting"],
      ["join", "function", "@example/greeting-library/greeting"],
      ["Greeter", "class", "@example/greeting-library/greeting"],
      ["GREETING_PHRASE", "other", "@example/greeting-library/greeting"],
      ["repeat", "function", "@example/greeting-library/greeting"],
      ["now", "function", "@example/greeting-library/greeting"],
      ["LONG_WORDS", "constant", "@example/greeting-library/greeting"],
      ["GreetingOptions", "interface", "@example/greeting-library/greeting/type"],
      ["GreetingTone", "type", "@example/greeting-library/greeting/type"],
      ["SpokenGreetingOptions", "interface", "@example/greeting-library/greeting/type"],
      ["GreetingPair", "type", "@example/greeting-library/greeting/type"],
      ["Hello", "type", "@example/greeting-library/greeting/type"],
    ]);
  });

  test("writes signatures, summaries, examples, members and deprecation notes", async () => {
    const documentation = await documentationRead({ root: copyDocumentationFixture() });
    const find = (name: string) => documentation.modules[1]!.exports.find((item) => item.name === name)!;
    expect(find("greet")).toMatchObject({
      signatures: ["greet(properties: GreetingOptions): string"],
      summary: "A greeting for someone, as `Hello, <name>`.",
      examples: ['greet({ name: "Ada" }); // "Hello, Ada"'],
      members: [],
      deprecated: null,
    });
    expect(find("Greeting")).toMatchObject({
      signatures: ["Greeting(options: GreetingOptions): string"],
      examples: ['<Greeting name="Ada" />'],
    });
    expect(find("hello")).toMatchObject({ signatures: ["hello(name: string): string"], deprecated: "Use `greet`." });
    expect(find("LETTERS").signatures[0]).toBe(
      "LETTERS: { alpha; beta; gamma; delta; epsilon; zeta; eta; theta; … 4 more }",
    );
    expect(find("GreetingOptions")).toMatchObject({
      signatures: ["interface GreetingOptions"],
      summary: "How a greeting is said.",
      members: [
        { name: "name", type: "string", optional: false, summary: "Who is greeted.", default: "" },
        {
          name: "loud",
          type: "boolean",
          optional: true,
          summary: "Whether it ends with an exclamation mark.",
          default: "false",
        },
      ],
    });
    expect(find("SpokenGreetingOptions")).toMatchObject({
      signatures: ["interface SpokenGreetingOptions extends GreetingOptions"],
      members: [{ name: "speed", type: "number", summary: "How fast it is said, in words a minute." }],
    });
    expect(find("SpokenGreetingOptions").members).toHaveLength(1);
    expect(find("GreetingTone").signatures).toEqual(['type GreetingTone = "warm" | "formal"']);
    expect(find("join")).toMatchObject({
      signatures: ["join(...names: string[]): string"],
      examples: ['join("Ada", "Grace"); // "Ada, Grace"'],
    });
    expect(find("repeat").signatures[0]).toMatch(/^repeat\(say: \(first: string.{100,}…, times\?: number\): string$/);
    expect(find("now").signatures).toEqual(["now(): string"]);
    expect(find("LONG_WORDS").signatures).toEqual(["LONG_WORDS: { first; second }"]);
    expect(find("Greeter").signatures).toEqual(["class Greeter"]);
    expect(find("GREETING_PHRASE")).toMatchObject({ signatures: ["other GREETING_PHRASE"], summary: "" });
    expect(find("GreetingPair").members).toEqual([
      { name: "first", type: "string", optional: false, summary: "The first.", default: "" },
      { name: "second", type: "number", optional: true, summary: "The second.", default: "2" },
      { name: "say", type: "(loudly: boolean): void", optional: false, summary: "Says it.", default: "" },
    ]);
    expect(find("Hello").signatures[0]).toMatch(/^type Hello = "hello-in-a-first-very-long-way" \| .{100,}…$/);
    expect(find("Hello").signatures[0]!.length).toBe("type Hello = ".length + 161);
    expect(documentation.modules[0]).toMatchObject({ name: "content/phrase", summary: "Phrases, two folders deep." });
    expect(documentation.modules[0]!.exports[0]).toMatchObject({
      name: "PHRASE",
      signatures: ['PHRASE: "Good morning"'],
    });
  });

  test("reads a package of one module, and a TypeDoc configuration without exclusions", async () => {
    const root = copyDocumentationFixture();
    rmSync(join(root, "source/greeting"), { recursive: true });
    rmSync(join(root, "source/ignored"), { recursive: true });
    writeFileSync(join(root, "typedoc.json"), "{}");
    const documentation = await documentationRead({ root });
    expect(documentation.modules).toEqual([
      {
        name: "content/phrase",
        summary: "Phrases, two folders deep.",
        exports: [expect.objectContaining({ name: "PHRASE", import: "@example/greeting-library/content/phrase" })],
      },
    ]);
  });

  test("leaves out modules without exports, and reads a package without modules", async () => {
    const root = copyDocumentationFixture();
    rmSync(join(root, "source"), { recursive: true });
    mkdirSync(join(root, "source/empty"), { recursive: true });
    writeFileSync(join(root, "source/empty/index.ts"), "export {};\n");
    expect((await documentationRead({ root })).modules).toEqual([]);
    mkdirSync(join(root, "source/blank"));
    writeFileSync(join(root, "source/blank/index.ts"), "export {};\n");
    expect((await documentationRead({ root })).modules).toEqual([]);
    rmSync(join(root, "source"), { recursive: true });
    mkdirSync(join(root, "source"));
    expect((await documentationRead({ root })).modules).toEqual([]);
  });

  test("installs a package with a command as a development dependency", async () => {
    const root = copyDocumentationFixture();
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    writeFileSync(join(root, "package.json"), JSON.stringify({ ...manifest, bin: { greet: "./greet.js" } }));
    expect((await documentationRead({ root })).install).toBe("pnpm add -D @example/greeting-library");
  });

  test("reads a package without a guide, a homepage or a TypeDoc configuration", async () => {
    const root = copyDocumentationFixture();
    rmSync(join(root, "source/documentation"), { recursive: true });
    rmSync(join(root, "typedoc.json"));
    writeFileSync(join(root, "package.json"), JSON.stringify({ name: "@example/plain", version: "0.1.0" }));
    const documentation = await documentationRead({ root });
    expect(documentation).toMatchObject({
      description: "",
      homepage: "",
      guide: "",
      install: "pnpm add @example/plain",
    });
    expect(documentation.modules.map((module) => module.name)).toEqual([
      "content/phrase",
      "greeting",
      "ignored/unit-test-only",
    ]);
  });
});
