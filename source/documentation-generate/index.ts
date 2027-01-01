import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { documentationRead } from "@sharadox/library-build-web-library/documentation-read";
import { documentationReadme } from "@sharadox/library-build-web-library/documentation-readme";
import { documentationText } from "@sharadox/library-build-web-library/documentation-text";
import type {
  DocumentationGenerateOptions,
  DocumentationGenerateResult,
} from "@sharadox/library-build-web-library/documentation-generate/type";

/** The file that holds the documentation, shipped in the package for the sites that show it. */
const DATA = "documentation.json";

type Format = (text: string, file: string) => Promise<string>;

/** The package's own Prettier, with its configuration, or nothing when it has none installed. */
async function formatter(root: string): Promise<Format> {
  let prettier: typeof import("prettier");
  try {
    const path = createRequire(join(root, "package.json")).resolve("prettier");
    // Resolved for `require`, Prettier's CommonJS build: its exports are the module's default.
    prettier = ((await import(pathToFileURL(path).href)) as { default: typeof import("prettier") }).default;
  } catch {
    return async (text) => text;
  }
  return async (text, file) => {
    const filepath = join(root, file);
    return prettier.format(text, { ...(await prettier.resolveConfig(filepath)), filepath });
  };
}

/** The package's manifest with `documentation.json` in its published files and exports, where it has them. */
function manifestText(root: string): string {
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
    files?: string[];
    exports?: Record<string, unknown>;
  };
  if (manifest.files && !manifest.files.includes(DATA)) manifest.files = [...manifest.files, DATA];
  if (manifest.exports && !(`./${DATA}` in manifest.exports)) {
    manifest.exports = { [`./${DATA}`]: `./${DATA}`, ...manifest.exports };
  }
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/**
 * Writes a package's documentation from its one source, its JSDoc (`documentationRead`): `documentation.json` (the
 * data its documentation pages are drawn from, added to the package's published files and exports), `llms.txt` and
 * the short README, each formatted by the package's own Prettier. With `check`, writes nothing and lists the files out
 * of date, for continuous integration.
 *
 * @example
 * const { changed } = await documentationGenerate({ root: ".", check: true });
 * if (changed.length > 0) process.exitCode = 1;
 */
export async function documentationGenerate({
  root,
  check = false,
}: DocumentationGenerateOptions): Promise<DocumentationGenerateResult> {
  const documentation = await documentationRead({ root });
  const format = await formatter(root);
  const files: [string, string][] = [
    [DATA, `${JSON.stringify(documentation, null, 2)}\n`],
    ["llms.txt", documentationText(documentation)],
    ["README.md", documentationReadme(documentation)],
    ["package.json", manifestText(root)],
  ];
  const changed: string[] = [];
  for (const [file, text] of files) {
    const path = join(root, file);
    const wanted = file === "llms.txt" ? text : await format(text, file);
    if (existsSync(path) && readFileSync(path, "utf8") === wanted) continue;
    changed.push(file);
    if (!check) writeFileSync(path, wanted);
  }
  return { changed };
}
