import type { JSX } from "@solidjs/web";

/** A numbered list of steps. */
export function Steps(props: { children: JSX.Element }): JSX.Element {
  return <div class="fd-steps">{props.children}</div>;
}

/** One step of `<Steps />`. */
export function Step(props: { children: JSX.Element }): JSX.Element {
  return <div class="fd-step">{props.children}</div>;
}
