import type { JSX } from "@solidjs/web";
import type {
  HighlightsHighlighter,
  HighlightsOptions,
} from "fumadocs-core/highlight/highlights";

import { createHighlights } from "fumadocs-core/highlight/highlights";
import { createMemo, omit } from "solid-js";

import type { Components } from "@/hast";

import type { DynamicCodeblockProps as BaseDynamicCodeblockProps } from "./dynamic-codeblock.core";

import { DynamicCodeBlock as BaseDynamicCodeBlock } from "./dynamic-codeblock.core";

type DynamicCodeblockProps = Omit<
  BaseDynamicCodeblockProps,
  "highlighter" | "components"
> & {
  options?: HighlightsOptions & { components?: Partial<Components> };
};

/** Created on first use, then shared by every block without options. */
const shared: { highlighter?: HighlightsHighlighter } = {};

/** Highlights code in the browser with the bundled languages. */
function DynamicCodeBlock(props: DynamicCodeblockProps): JSX.Element {
  const highlighter = createMemo(() => {
    if (props.options) {
      const options = omit(props.options, "components");
      return createHighlights({ ...options });
    }
    shared.highlighter ??= createHighlights();
    return shared.highlighter;
  });
  const rest = omit(props, "options");
  return (
    <BaseDynamicCodeBlock
      {...rest}
      highlighter={highlighter()}
      components={props.options?.components}
    />
  );
}

export type { DynamicCodeblockProps };
export { DynamicCodeBlock };
