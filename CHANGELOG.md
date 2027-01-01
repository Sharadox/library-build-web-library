# Changelog

What changed in each version of `@sharadox/library-build-web-library`, newest first.

## 0.4.1

llms.txt is an index: each export in a line (its signatures and the first sentence of its JSDoc), the rest left to the full documentation; the homepage is the library's section of sharadox.com/documentation.

## 0.4.0

documentation-generate: a package's documentation.json, llms.txt and short README written from its JSDoc (through TypeDoc) and its guide, source/guide/index.md; --check lists what is out of date. documentationRead, documentationText, documentationModuleText, documentationExportText and documentationReadme from code.

## 0.3.2

Luis Pires Decor: account system 0.41 and the Application, open only to the owner

## 0.3.1

PDFs and texts are copied into the build as they are, so a brand library's print files and phrases ship with its other generated assets.

## 0.3.0

Actions named by their verb: the export path `list-file` is now `file-list` (`listFiles` unchanged).

## 0.2.1

Workflows from git-hub-action-library v0.2.2: npm Trusted Publishing only

## 0.2.0

style-web-library's Sass helpers (`style-helper`) are on the Sass load path, so `@use "style-helper"` works in every library, test and site.

## 0.1.2

- American English; engines follows the Node.js LTS (#3)

## 0.1.1

- Build the current folder from the command (0.1.1) (#1)

## 0.1.0

- Start library-build-web-library (0.1.0)
