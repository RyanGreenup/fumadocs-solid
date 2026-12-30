import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { createHighlights } from "fumadocs-core/highlight/highlights";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createServerCodeBlock, ServerCodeBlock } from "./codeblock.rsc";

const code = "const answer = 42;";

let cleanup!: (() => void) | undefined;

/** Mount a code block and wait for its language to load. */
async function mount(
  block: () => JSX.Element,
): Promise<{ host: HTMLDivElement; token: HTMLElement }> {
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

describe("server code block", () => {
  afterEach(() => cleanup?.());

  it(
    "highlights with GitHub light and dark by default",
    { timeout: 5000 },
    async () => {
      const { host, token } = await mount(() => (
        <ServerCodeBlock
          code={code}
          lang="ts"
          codeblock={{ title: "answer.ts" }}
        />
      ));

      expect(host.querySelector("code")?.textContent).toBe(code);
      expect(host.querySelector("figure")?.textContent).toContain("answer.ts");
      expect(token.textContent.trim()).toBe("const");
      expect(token.style.getPropertyValue("--shiki-light")).toBe("#d73a49");
      expect(token.style.getPropertyValue("--shiki-dark")).toBe("#f97583");
    },
  );

  it(
    "passes highlight options and components through",
    { timeout: 5000 },
    async () => {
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

      expect(host.querySelector("pre[data-custom]")).not.toBeNull();
      expect(host.querySelector("figure")).toBeNull();
      expect(token.style.getPropertyValue("--shiki-day")).toBe("#d73a49");
      expect(token.style.getPropertyValue("--shiki-dark")).toBe("");
    },
  );

  it(
    "uses the given highlighter over highlight options",
    { timeout: 5000 },
    async () => {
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

      const tokens = await vi.waitFor(() => {
        flush();
        const found = host.querySelectorAll<HTMLElement>(
          "code .line > span:first-child",
        );

        expect(found).toHaveLength(2);

        return found;
      });
      for (const token of tokens) {
        expect(token.style.getPropertyValue("--own-light")).toBe("#d73a49");
      }
    },
  );
});
