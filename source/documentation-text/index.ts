import type {
  Documentation,
  DocumentationExport,
  DocumentationMember,
  DocumentationModule,
} from "@sharadox/library-build-web-library/documentation-read/type";

/** A fenced code block. */
const fence = (language: string, code: string) => `\`\`\`${language}\n${code}\n\`\`\``;

/** A member as a list item, its words on one line: `- \`name?: Type\`: what it is (default \`value\`)`. */
function memberText(member: DocumentationMember): string {
  const summary = member.summary.replace(/\s*\n\s*/g, " ");
  const label = `\`${member.name}${member.optional ? "?" : ""}: ${member.type}\``;
  return `- ${label}${summary ? `: ${summary}` : ""}${member.default ? ` (default \`${member.default}\`)` : ""}`;
}

/**
 * One export as Markdown, its heading at `level`: its name and kind, its signatures, its deprecation note, its summary,
 * its members and its examples, each part only when it has one.
 *
 * @example
 * documentationExportText(documentation.modules[0].exports[0], 4); // "#### `greet` (function)\n\n```ts\ngreet(…"
 */
export function documentationExportText(item: DocumentationExport, level: number): string {
  return [
    `${"#".repeat(level)} \`${item.name}\` (${item.kind})`,
    fence("ts", item.signatures.join("\n")),
    item.deprecated === null ? "" : `Deprecated: ${item.deprecated}`,
    item.summary,
    item.members.map(memberText).join("\n"),
    ...item.examples.map((example) => fence("tsx", example)),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * One module as Markdown, its heading at `level` (its import, from the package's name), then its summary and every
 * export a level under it.
 *
 * @example
 * documentationModuleText(documentation.modules[0], documentation.name, 3); // "### `@example/greeting/greeting`\n\n…"
 */
export function documentationModuleText(module: DocumentationModule, packageName: string, level: number): string {
  return [
    `${"#".repeat(level)} \`${packageName}/${module.name}\``,
    module.summary,
    ...module.exports.map((item) => documentationExportText(item, level + 1)),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * A package's `llms.txt` (llmstxt.org): its name, its description, where its full documentation is, its guide, how to
 * install it, and every module's exports with their signatures, words and examples, all from its documentation.
 *
 * @example
 * writeFileSync("llms.txt", documentationText(await documentationRead({ root: "." })));
 */
export function documentationText(documentation: Documentation): string {
  return `${[
    `# ${documentation.name}`,
    documentation.description && `> ${documentation.description}`,
    documentation.homepage && `Full documentation: ${documentation.homepage}`,
    documentation.guide,
    `## Install\n\n${fence("sh", documentation.install)}`,
    documentation.modules.length > 0 ? "## API" : "",
    ...documentation.modules.map((module) => documentationModuleText(module, documentation.name, 3)),
  ]
    .filter(Boolean)
    .join("\n\n")}\n`;
}
