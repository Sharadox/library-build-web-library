import type { Documentation } from "@sharadox/library-build-web-library/documentation-read/type";

/**
 * A package's README, short, as GitHub and npm show it: its name, its description, how to install it, where its full
 * documentation is (its homepage, and its `llms.txt` for AI assistants) and its license. Everything else lives in the
 * JSDoc and the guide, the one source the documentation is written from.
 *
 * @example
 * writeFileSync("README.md", documentationReadme(await documentationRead({ root: "." })));
 */
export function documentationReadme(documentation: Documentation): string {
  const where = documentation.homepage
    ? `Every export, with its examples: ${documentation.homepage}. The same for AI assistants, in one file: [llms.txt](llms.txt).`
    : "Every export, with its examples, is in [llms.txt](llms.txt).";
  return `${[
    `# ${documentation.name}`,
    documentation.description,
    `## Install\n\n\`\`\`sh\n${documentation.install}\n\`\`\``,
    `## Documentation\n\n${where}`,
    "## License\n\nSee [LICENSE.md](LICENSE.md).",
  ]
    .filter(Boolean)
    .join("\n\n")}\n`;
}
