import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { createHighlights } from "fumadocs-core/highlight/highlights";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";

import { createServerCodeBlock, ServerCodeBlock } from "./codeblock.rsc";

const code = "const answer = 42;";

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

/** Mount a code block and wait for its language to load. */
async function mount(block: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(block, host);
  cleanup = () => {
    dispose();
    host.remove();
  };
  const token = await vi.waitUntil(() => {
    flush();
    return host.querySelector<HTMLElement>("code .line span");
  });
  return { host, token };
}

test("highlights with GitHub light and dark by default", async () => {
  const { host, token } = await mount(() => (
    <ServerCodeBlock code={code} lang="ts" codeblock={{ title: "answer.ts" }} />
  ));

  expect(host.querySelector("code")!.textContent).toBe(code);
  expect(host.querySelector("figure")!.textContent).toContain("answer.ts");
  expect(token.textContent!.trim()).toBe("const");
  expect(token.style.getPropertyValue("--shiki-light")).toBe("#d73a49");
  expect(token.style.getPropertyValue("--shiki-dark")).toBe("#f97583");
});

test("passes highlight options and components through", async () => {
  const { host, token } = await mount(() => (
    <ServerCodeBlock
      code={code}
      lang="ts"
      themes={{ day: "github-light" }}
      components={{
        pre: (props) => <pre data-custom="">{props.children}</pre>,
      }}
    />
  ));

  expect(host.querySelector("pre[data-custom]")).toBeTruthy();
  expect(host.querySelector("figure")).toBeNull();
  expect(token.style.getPropertyValue("--shiki-day")).toBe("#d73a49");
  expect(token.style.getPropertyValue("--shiki-dark")).toBe("");
});

test("uses the given highlighter over highlight options", async () => {
  const highlighter = createHighlights({ cssVariablePrefix: "--own-" });
  const Bound = createServerCodeBlock({ highlighter });
  const { host } = await mount(() => (
    <>
      <ServerCodeBlock
        code={code}
        lang="ts"
        highlighter={highlighter}
        cssVariablePrefix="--ignored-"
      />
      <Bound code={code} lang="ts" />
    </>
  ));

  const tokens = await vi.waitUntil(() => {
    flush();
    const found = [
      ...host.querySelectorAll<HTMLElement>("code .line > span:first-child"),
    ];
    return found.length === 2 && found;
  });
  for (const token of tokens)
    expect(token.style.getPropertyValue("--own-light")).toBe("#d73a49");
});
