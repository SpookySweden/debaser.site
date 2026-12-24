/**
 * NO HITCH (2026-12-24, docs/lanes/no-hitch): a long piece of work written once, as steps with a pause between, and used two ways: a step at a time
 * by whoever has a picture to keep up with, or all at once by whoever needs it now. Whatever the pauses, what comes out is the same.
 */
export type Steps<T> = Generator<void, T, void>;

/** All that is left of it, now. */
export function allOf<T>(steps: Steps<T>): T {
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}
/** What such a piece of work hands over at its end. */
export type Made<F extends (...given: never[]) => unknown> = ReturnType<F> extends Generator<void, infer T, void> ? T : never;
