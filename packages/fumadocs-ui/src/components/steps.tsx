import type { JSX } from "@solidjs/web";

export function Steps(props: { children: JSX.Element }) {
  return <div class="fd-steps">{props.children}</div>;
}

export function Step(props: { children: JSX.Element }) {
  return <div class="fd-step">{props.children}</div>;
}
