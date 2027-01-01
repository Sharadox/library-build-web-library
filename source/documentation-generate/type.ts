/** What `documentationGenerate` writes, or checks. */
export interface DocumentationGenerateOptions {
  /** The package's folder. */
  root: string;
  /** Only compares: writes nothing and lists what is out of date. */
  check?: boolean;
}

/** What `documentationGenerate` found. */
export interface DocumentationGenerateResult {
  /** The files written (or, when checking, out of date), relative to the package's folder. */
  changed: string[];
}
