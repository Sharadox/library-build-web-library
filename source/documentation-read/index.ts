import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, matchesGlob, relative } from "node:path";
import {
  Application,
  type ContainerReflection,
  Comment,
  DeclarationReflection,
  ReflectionKind,
  type CommentDisplayPart,
  type SignatureReflection,
  type SomeType,
} from "typedoc";
import type {
  Documentation,
  DocumentationExport,
  DocumentationKind,
  DocumentationMember,
  DocumentationModule,
  DocumentationReadOptions,
} from "@sharadox/library-build-web-library/documentation-read/type";

/** The longest type a signature shows whole; longer ones are cut with `…`. */
const LONGEST_TYPE = 160;
/** How many keys a long object type shows before `… N more`. */
const SHOWN_KEYS = 8;
/** Folders that are never modules: test fixtures, and the scripts a package script runs (`<thing>/entry/index.ts`). */
const SKIPPED_FOLDERS = new Set(["test-fixture", "entry"]);
/** The files that make a module: its code and its types. */
const MODULE_FILES = new Set(["index.ts", "index.tsx", "type.ts"]);

const KINDS: [ReflectionKind, DocumentationKind][] = [
  [ReflectionKind.Function, "function"],
  [ReflectionKind.Variable, "constant"],
  [ReflectionKind.TypeAlias, "type"],
  [ReflectionKind.Interface, "interface"],
  [ReflectionKind.Class, "class"],
  [ReflectionKind.Enum, "enum"],
];

/** Every module file under `source/`, except test fixtures and what TypeDoc's configuration excludes. */
function moduleFiles(root: string, exclude: readonly string[]): string[] {
  const found: string[] = [];
  const visit = (folder: string) => {
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!SKIPPED_FOLDERS.has(entry.name)) visit(path);
      } else if (MODULE_FILES.has(entry.name) && !exclude.some((glob) => matchesGlob(path, glob))) found.push(path);
    }
  };
  visit("source");
  return found.sort();
}

/** A comment's words as Markdown, trimmed. */
const text = (parts: readonly CommentDisplayPart[] | undefined) => Comment.combineDisplayParts(parts).trim();

/** A code block's code without its Markdown fence. */
const unfence = (code: string) => code.replace(/^```[a-z]*\n/, "").replace(/\n```$/, "");

/** A type as written, long ones cut: an object type by its keys, anything else at `LONGEST_TYPE` characters. */
function typeText(type: SomeType | undefined): string {
  const whole = type?.toString() ?? "unknown";
  if (whole.length <= LONGEST_TYPE) return whole;
  const keys = type?.type === "reflection" ? (type.declaration.children ?? []).map((child) => child.name) : [];
  if (keys.length > 0) {
    const more = keys.length > SHOWN_KEYS ? `; … ${keys.length - SHOWN_KEYS} more` : "";
    return `{ ${keys.slice(0, SHOWN_KEYS).join("; ")}${more} }`;
  }
  return `${whole.slice(0, LONGEST_TYPE)}…`;
}

/** A tag's words, without a code fence or backticks (`@defaultValue`, `@deprecated`). */
function tagText(comment: Comment | undefined, ...tags: `@${string}`[]): string | null {
  const tag = tags.map((name) => comment?.getTag(name)).find(Boolean);
  return tag ? unfence(text(tag.content)).replace(/^`(.*)`$/, "$1") : null;
}

/** One function signature as a line: `name(first: Type, second?: Type): Returned`. */
function signatureText(name: string, signature: SignatureReflection): string {
  const parameters = signature.parameters!.map((parameter) => {
    const label = parameter.name === "__namedParameters" ? "properties" : parameter.name;
    const optional = parameter.flags.isOptional || parameter.defaultValue !== undefined ? "?" : "";
    return `${parameter.flags.isRest ? "..." : ""}${label}${optional}: ${typeText(parameter.type)}`;
  });
  return `${name}(${parameters.join(", ")}): ${typeText(signature.type)}`;
}

/** What an interface or class builds on, as ` extends First, Second`; empty when nothing. */
function heritage(reflection: DeclarationReflection): string {
  const types = reflection.extendedTypes ?? [];
  return types.length > 0 ? ` extends ${types.map((type) => typeText(type)).join(", ")}` : "";
}

/** An interface's or object type's own properties (inherited ones are its `extends`' own). */
function members(reflection: DeclarationReflection): DocumentationMember[] {
  return (reflection.children ?? [])
    .filter((child) => !child.inheritedFrom)
    .map((child) => ({
      name: child.name,
      type: child.signatures ? signatureText("", child.signatures[0]!).slice(0) : typeText(child.type),
      optional: child.flags.isOptional,
      summary: text((child.comment ?? child.signatures?.[0]?.comment)?.summary),
      default: tagText(child.comment, "@defaultValue", "@default") ?? "",
    }));
}

/** One export's documentation. */
function exportRead(reflection: DeclarationReflection, specifier: string): DocumentationExport {
  const found = KINDS.find(([kind]) => reflection.kindOf(kind))?.[1] ?? "other";
  const kind = found === "function" && /^[A-Z]/.test(reflection.name) ? "component" : found;
  const comment = reflection.comment ?? reflection.signatures?.[0]?.comment;
  const signatures =
    found === "function"
      ? reflection.signatures!.map((signature) => signatureText(reflection.name, signature))
      : found === "constant"
        ? [`${reflection.name}: ${typeText(reflection.type)}`]
        : found === "type"
          ? [`type ${reflection.name} = ${typeText(reflection.type)}`]
          : [`${found} ${reflection.name}${heritage(reflection)}`];
  return {
    name: reflection.name,
    kind,
    import: specifier,
    signatures,
    summary: text(comment?.summary),
    examples: (comment?.blockTags ?? [])
      .filter((tag) => tag.tag === "@example")
      .map((tag) => unfence(text(tag.content))),
    members: found === "interface" || found === "type" ? members(reflection) : [],
    deprecated: tagText(comment, "@deprecated"),
  };
}

/** Every module's exports, read by TypeDoc from the module files, into `modules` by name. */
async function modulesRead(
  root: string,
  files: string[],
  packageName: string,
  modules: Map<string, DocumentationModule>,
) {
  const application = await Application.bootstrap({
    entryPoints: files.map((file) => join(root, file)),
    entryPointStrategy: "resolve",
    tsconfig: join(root, "tsconfig.json"),
    skipErrorChecking: true,
    excludeExternals: true,
    sort: ["source-order"],
    readme: "none",
    logLevel: "None",
  });
  const project = (await application.convert())!;
  // With one entry point, TypeDoc makes the project itself the module.
  const single = files.length === 1;
  for (const reflection of single ? [project] : (project.children ?? [])) {
    const file = single ? files[0]! : relative(root, (reflection as DeclarationReflection).sources![0]!.fullFileName);
    const name = file.replace(/^source\//, "").replace(/\/(index\.tsx?|type\.ts)$/, "");
    const specifier = `${packageName}/${name}${file.endsWith("/type.ts") ? "/type" : ""}`;
    const module = modules.get(name);
    modules.set(name, {
      name,
      summary: module?.summary || text((reflection as ContainerReflection & { comment?: Comment }).comment?.summary),
      exports: [
        ...(module?.exports ?? []),
        ...(reflection.children ?? []).map((child) => exportRead(child, specifier)),
      ],
    });
  }
}

/**
 * A package's whole documentation, read from its `package.json`, its guide (`source/guide/index.md`) and,
 * through TypeDoc, the JSDoc and types of every module: each `index.ts(x)` and `type.ts` under `source/` (test
 * fixtures, `entry/` scripts and the globs in `typedoc.json`'s `exclude` left out), its exports in source order, a module per folder.
 *
 * @example
 * const documentation = await documentationRead({ root: "." });
 * documentation.modules[0].exports[0].signatures[0]; // "greet(properties: GreetingOptions): string"
 */
export async function documentationRead({ root }: DocumentationReadOptions): Promise<Documentation> {
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as Record<string, string | undefined>;
  const typedoc = join(root, "typedoc.json");
  const exclude = existsSync(typedoc)
    ? ((JSON.parse(readFileSync(typedoc, "utf8")) as { exclude?: string[] }).exclude ?? [])
    : [];
  const files = moduleFiles(root, exclude);
  const modules = new Map<string, DocumentationModule>();
  if (files.length > 0) await modulesRead(root, files, manifest.name!, modules);
  const guide = join(root, "source/guide/index.md");
  return {
    name: manifest.name!,
    description: manifest.description ?? "",
    homepage: manifest.homepage ?? "",
    install: `pnpm add${manifest.bin ? " -D" : ""} ${manifest.name}`,
    guide: existsSync(guide) ? readFileSync(guide, "utf8").trim() : "",
    modules: [...modules.values()]
      .filter((module) => module.exports.length > 0)
      .sort((first, second) => first.name.localeCompare(second.name)),
  };
}
