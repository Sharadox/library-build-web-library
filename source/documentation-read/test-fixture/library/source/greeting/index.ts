import type { GreetingOptions } from "./type.ts";

/**
 * A greeting for someone, as `Hello, <name>`.
 *
 * @example
 * greet({ name: "Ada" }); // "Hello, Ada"
 */
export function greet({ name, loud = false }: GreetingOptions): string {
  return `Hello, ${name}${loud ? "!" : ""}`;
}

/**
 * A greeting drawn as a paragraph.
 *
 * @example
 * <Greeting name="Ada" />
 */
export function Greeting(options: GreetingOptions) {
  return greet(options);
}

/**
 * The old greeting.
 *
 * @deprecated Use `greet`.
 */
export const hello = (name: string): string => greet({ name });

/** Every letter greetings start with, and far more words than fit on one line of a signature. */
export const LETTERS = {
  alpha: "a very long value that is there only to make the type longer than a signature should ever be shown",
  beta: "another very long value that is there only to make the type longer than a signature should ever be",
  gamma: "c",
  delta: "d",
  epsilon: "e",
  zeta: "f",
  eta: "g",
  theta: "h",
  iota: "i",
  kappa: "j",
  lambda: "k",
  mu: "l",
};

/**
 * Every name, joined.
 *
 * @example
 * ```ts
 * join("Ada", "Grace"); // "Ada, Grace"
 * ```
 */
export function join(...names: string[]): string {
  return names.join(", ");
}

/** Says greetings again and again. */
export class Greeter {
  /** How many it said. */
  count = 0;
}

export { PHRASE as GREETING_PHRASE } from "../content/phrase/index.ts";

/** Says something a number of times, through a callback with a long type. */
export function repeat(
  say: (
    first: string,
    second: string,
    third: string,
    fourth: string,
    fifth: string,
    sixth: string,
    seventh: string,
    eighth: string,
    ninth: string,
    tenth: string,
    eleventh: string,
  ) => string,
  times = 2,
): string {
  return say("a", "b", "c", "d", "e", "f", String(times), "h", "i", "j", "k");
}

/** The time, now. */
export function now(): string {
  return new Date().toISOString();
}

/** Two long words. */
export const LONG_WORDS = {
  first: "a first word far longer than any signature should ever show to anyone reading it",
  second: "a second word far longer than any signature should ever show to anyone reading it",
} as const;
