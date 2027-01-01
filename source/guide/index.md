Builds a React component library for bundlers such as Next.js with one command, so no library needs its own build
scripts, and writes its documentation from its JSDoc with another.

## `library-build`

1. **Clears** `distribution/`.
2. **Compiles TypeScript** with your `tsconfig.build.json`.
3. **Compiles Sass modules:** each `*.module.scss` becomes `*.module.css` next to the JavaScript, with `source/` on
   the Sass load path (and style-web-library's `distribution/`, for `@use "style-helper"`).
4. **Copies assets as they are:** CSS, Sass partials and tokens (so applications can `@use` them), fonts, images, JSON
   data, 3D models, PDFs and texts (a brand library's generated print files and phrases).
5. **Points the JavaScript at the compiled CSS:** `./index.module.scss` becomes `./index.module.css`, so applications
   need no Sass.

Unit, benchmark and end-to-end tests, `test-fixture/` folders and screenshot snapshots are never copied.

```jsonc
// package.json
{ "scripts": { "build": "library-build" } }
```

## `documentation-generate`

The JSDoc in the code is the one source of a library's documentation. `documentation-generate` reads it through
TypeDoc (every `index.ts(x)` and `type.ts` under `source/`, a module per folder, leaving out test fixtures, `entry/` scripts and
`typedoc.json`'s `exclude` globs), with the package's description and homepage and this guide
(`source/guide/index.md`: what no single export says), and writes:

- `documentation.json`: the whole documentation as data (`Documentation`), added to the package's published `files`
  and `exports` (`<package>/documentation.json`), for the sites that draw documentation pages from it;
- `llms.txt`: the same for AI assistants, in Markdown;
- `README.md`: short, for GitHub and npm: the description, the install command and where the full documentation is
  (the package's homepage).

Never edit those three by hand: change the JSDoc or the guide, then run it again. `documentation-generate --check`
writes nothing and fails when any of them is out of date, for continuous integration:

```jsonc
// package.json
{ "scripts": { "documentation:build": "documentation-generate", "lint": "eslint . && documentation-generate --check" } }
```
