/** How a greeting is said. */
export interface GreetingOptions {
  /** Who is greeted. */
  name: string;
  /**
   * Whether it ends with an exclamation mark.
   *
   * @defaultValue false
   */
  loud?: boolean;
}

/** The tones a greeting can take. */
export type GreetingTone = "warm" | "formal";

/** A greeting said aloud: every greeting option, and its own. */
export interface SpokenGreetingOptions extends GreetingOptions {
  /** How fast it is said, in words a minute. */
  speed: number;
}

/** Two parts of a greeting. */
export type GreetingPair = {
  /** The first. */
  first: string;
  /**
   * The second.
   *
   * @default `2`
   */
  second?: number;
  /** Says it. */
  say(loudly: boolean): void;
};

/** Every way of writing hello, far longer than a signature shows. */
export type Hello =
  | "hello-in-a-first-very-long-way"
  | "hello-in-a-second-very-long-way"
  | "hello-in-a-third-very-long-way"
  | "hello-in-a-fourth-very-long-way"
  | "hello-in-a-fifth-very-long-way"
  | "hello-in-a-sixth-very-long-way";
