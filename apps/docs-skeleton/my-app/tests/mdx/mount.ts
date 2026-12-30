import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { onTestFinished } from "vitest";

/** Renders into the page until the test ends. */
export function mount(body: () => JSX.Element): HTMLElement {
  const host = document.createElement("div");
  host.style.width = "640px";
  document.body.append(host);
  // The last callback runs first, so the body is disposed before its host goes.
  onTestFinished(() => {
    host.remove();
  });
  onTestFinished(render(body, host));
  flush();
  return host;
}
