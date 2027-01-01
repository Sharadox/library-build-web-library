#!/usr/bin/env node
// The documentation-generate command: writes the package's documentation.json, llms.txt and README from its JSDoc,
// or, with --check, lists what is out of date and fails.
import { documentationGenerate } from "@sharadox/library-build-web-library/documentation-generate";

const check = process.argv.includes("--check");
const { changed } = await documentationGenerate({ root: process.cwd(), check });
for (const file of changed) console.log(`${check ? "out of date" : "written"}: ${file}`);
if (check && changed.length > 0) {
  console.error("The documentation is out of date: run documentation-generate and commit what it writes.");
  process.exitCode = 1;
}
