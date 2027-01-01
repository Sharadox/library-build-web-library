import { describe, expect, test } from "vitest";
import type { Documentation } from "@sharadox/library-build-web-library/documentation-read/type";
import { documentationReadme } from "@sharadox/library-build-web-library/documentation-readme";

const DOCUMENTATION: Documentation = {
  name: "@example/greeting",
  description: "Says hello.",
  homepage: "https://example.com/documentation/greeting",
  guide: "Call `greet`.",
  install: "pnpm add -D @example/greeting",
  modules: [],
};

describe("documentationReadme", () => {
  test("writes a short README pointing at the full documentation", () => {
    expect(documentationReadme(DOCUMENTATION)).toBe(
      [
        "# @example/greeting",
        "",
        "Says hello.",
        "",
        "## Install",
        "",
        "```sh",
        "pnpm add -D @example/greeting",
        "```",
        "",
        "## Documentation",
        "",
        "Every export, with its examples: https://example.com/documentation/greeting. The same for AI assistants, in one file: [llms.txt](llms.txt).",
        "",
        "## License",
        "",
        "See [LICENSE.md](LICENSE.md).",
        "",
      ].join("\n"),
    );
  });

  test("points at llms.txt alone when the package has no homepage, and leaves out an empty description", () => {
    const readme = documentationReadme({ ...DOCUMENTATION, homepage: "", description: "" });
    expect(readme.startsWith("# @example/greeting\n\n## Install")).toBe(true);
    expect(readme).toContain("\n\nEvery export, with its examples, is in [llms.txt](llms.txt).\n\n");
  });
});
