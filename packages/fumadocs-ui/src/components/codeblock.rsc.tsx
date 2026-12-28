import type {
  Highlighter,
  HighlightHastOptions,
} from "fumadocs-core/highlight";

import { createHighlights } from "fumadocs-core/highlight/highlights";
import { createMemo, omit } from "solid-js";

import type { Components } from "@/hast";

import type { CodeBlockProps } from "./codeblock";

import {
  createDynamicCodeBlock,
  DynamicCodeBlock,
} from "./dynamic-codeblock.core";

// `structure` and `meta` were never applied here, so they are not accepted.
export type ServerCodeBlockProps = Omit<
  HighlightHastOptions,
  "structure" | "meta"
> & {
  code: string;
  components?: Partial<Components>;
  /** Props for the default `pre` renderer. */
  codeblock?: CodeBlockProps;
};

export function ServerCodeBlock(props: ServerCodeBlockProps) {
  const highlighter = createMemo(
    () =>
      props.highlighter ??
      createHighlights({
        ...omit(
          props,
          "code",
          "lang",
          "codeblock",
          "components",
          "highlighter",
        ),
      }),
  );

  return (
    <DynamicCodeBlock
      code={props.code}
      lang={props.lang}
      codeblock={props.codeblock}
      components={props.components}
      highlighter={highlighter()}
    />
  );
}

export function createServerCodeBlock(options: { highlighter: Highlighter }) {
  return createDynamicCodeBlock(options);
}
