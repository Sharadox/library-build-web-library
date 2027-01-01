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

/** The first sentence of some words, on one line: up to the first `.`, `!` or `?` followed by a space or the end. */
function firstSentence(words: string): string {
  const line = words.replace(/\s+/g, " ").trim();
  return /^.*?[.!?](?= |$)/.exec(line)?.[0] ?? line;
}

/** One export as a line of the API index: its signatures, the first sentence of its summary, its deprecation note. */
function exportLine(item: DocumentationExport): string {
  const summary = item.summary ? `: ${firstSentence(item.summary)}` : "";
  const deprecated = item.deprecated === null ? "" : ` (deprecated: ${item.deprecated})`;
  return `- ${item.signatures.map((signature) => `\`${signature}\``).join(", ")}${summary}${deprecated}`;
}

/**
 * A package's `llms.txt` (llmstxt.org): its name, its description, where its full documentation is, its guide, how to
 * install it, and an index of every module's exports, each in a line (its signature and the first sentence of its
 * JSDoc), the rest of their words, properties and examples left to the full documentation.
 *
 * @example
 * writeFileSync("llms.txt", documentationText(await documentationRead({ root: "." })));
 */
export function documentationText(documentation: Documentation): string {
  const more = documentation.homepage ? `${documentation.homepage}.` : "its JSDoc.";
  return `${[
    `# ${documentation.name}`,
    documentation.description && `> ${documentation.description}`,
    documentation.homepage && `Full documentation: ${documentation.homepage}`,
    documentation.guide,
    `## Install\n\n${fence("sh", documentation.install)}`,
    documentation.modules.length > 0
      ? `## API\n\nEach export in a line: its signature and the first sentence of its JSDoc. Its properties, examples and the rest of its words: ${more}`
      : "",
    ...documentation.modules.map((module) =>
      [
        `### \`${documentation.name}/${module.name}\``,
        module.summary && firstSentence(module.summary),
        module.exports.map(exportLine).join("\n"),
      ]
        .filter(Boolean)
        .join("\n\n"),
    ),
  ]
    .filter(Boolean)
    .join("\n\n")}\n`;
}
