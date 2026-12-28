import {
  createHighlights,
  type HighlightsHighlighter,
  type HighlightsOptions,
} from "fumadocs-core/highlight/highlights";
import { createMemo, omit } from "solid-js";

import type { Components } from "@/hast";

import * as Base from "./dynamic-codeblock.core";

export type DynamicCodeblockProps = Omit<
  Base.DynamicCodeblockProps,
  "highlighter" | "components"
> & {
  options?: HighlightsOptions & { components?: Partial<Components> };
};

let defaultHighlighter: HighlightsHighlighter | undefined;

export function DynamicCodeBlock(props: DynamicCodeblockProps) {
  const highlighter = createMemo(() => {
    if (!props.options) return (defaultHighlighter ??= createHighlights());
    const { components, ...options } = props.options;
    return createHighlights(options);
  });
  return (
    <Base.DynamicCodeBlock
      {...omit(props, "options")}
      highlighter={highlighter()}
      components={props.options?.components}
    />
  );
}
