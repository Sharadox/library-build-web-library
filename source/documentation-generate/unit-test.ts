import { cpSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { documentationGenerate } from "@sharadox/library-build-web-library/documentation-generate";

const fixture = fileURLToPath(new URL("../documentation-read/test-fixture/library/", import.meta.url));
const modules = fileURLToPath(new URL("../../node_modules", import.meta.url));

/** A copy of the fixture library in a temporary folder, with this repository's node_modules (and so Prettier) or not. */
const copyFixture = (withModules = true) => {
  const root = mkdtempSync(join(tmpdir(), "documentation-generate-"));
  cpSync(fixture, root, { recursive: true });
  if (withModules) symlinkSync(modules, join(root, "node_modules"), "dir");
  return root;
};
const read = (root: string, file: string) => readFileSync(join(root, file), "utf8");

describe("documentationGenerate", () => {
  test("writes documentation.json, llms.txt and the README, formatted, and ships documentation.json", async () => {
    const root = copyFixture();
    const manifest = JSON.parse(read(root, "package.json"));
    writeFileSync(
      join(root, "package.json"),
      JSON.stringify({ ...manifest, files: ["distribution"], exports: { "./*": "./distribution/*/index.js" } }),
    );
    expect(await documentationGenerate({ root })).toEqual({
      changed: ["documentation.json", "llms.txt", "README.md", "package.json"],
    });
    const documentation = JSON.parse(read(root, "documentation.json"));
    expect(documentation.name).toBe("@example/greeting-library");
    expect(read(root, "documentation.json")).toContain('"name": "@example/greeting-library",\n');
    expect(read(root, "llms.txt")).toContain(
      "- `greet(properties: GreetingOptions): string`: A greeting for someone, as `Hello, <name>`.",
    );
    expect(read(root, "README.md").startsWith("# @example/greeting-library\n\nSays hello.\n")).toBe(true);
    expect(JSON.parse(read(root, "package.json"))).toMatchObject({
      files: ["distribution", "documentation.json"],
      exports: { "./documentation.json": "./documentation.json", "./*": "./distribution/*/index.js" },
    });
    expect(Object.keys(JSON.parse(read(root, "package.json")).exports)[0]).toBe("./documentation.json");
    expect(read(root, "package.json")).toContain('\n  "name": "@example/greeting-library",\n');
    expect(await documentationGenerate({ root })).toEqual({ changed: [] });
  });

  test("checks without writing: lists what is out of date", async () => {
    const root = copyFixture();
    await documentationGenerate({ root });
    const greeting = join(root, "source/greeting/index.ts");
    writeFileSync(
      greeting,
      read(root, "source/greeting/index.ts").replace("A greeting for someone", "A hello for someone"),
    );
    const before = read(root, "llms.txt");
    expect(await documentationGenerate({ root, check: true })).toEqual({
      changed: ["documentation.json", "llms.txt"],
    });
    expect(read(root, "llms.txt")).toBe(before);
  });

  test("leaves package.json alone when the package publishes no file list and no exports", async () => {
    const root = copyFixture();
    expect((await documentationGenerate({ root })).changed).not.toContain("package.json");
  });

  test("writes the files unformatted where Prettier isn't installed", async () => {
    const root = copyFixture(false);
    await documentationGenerate({ root });
    expect(read(root, "documentation.json").endsWith("\n}\n")).toBe(true);
    expect(read(root, "documentation.json")).toContain('"signatures": [\n');
  });

  test("this package's own documentation.json, llms.txt and README are written from its JSDoc and guide", async () => {
    const root = fileURLToPath(new URL("../../", import.meta.url));
    expect(await documentationGenerate({ root, check: true })).toEqual({ changed: [] });
  }, 30_000);
});
