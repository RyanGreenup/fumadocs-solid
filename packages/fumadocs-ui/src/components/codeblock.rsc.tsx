import type { JSX } from "@solidjs/web";
import type {
  Highlighter,
  HighlightHastOptions,
} from "fumadocs-core/highlight";
import type { Component } from "solid-js";

import { createHighlights } from "fumadocs-core/highlight/highlights";
import { createMemo, omit } from "solid-js";

import type { Components } from "@/hast";

import type { CodeBlockProps } from "./codeblock";
import type { DynamicCodeblockProps } from "./dynamic-codeblock.core";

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

/** A highlighted code block that loads every bundled language by default. */
export function ServerCodeBlock(props: ServerCodeBlockProps): JSX.Element {
  const rest = omit(
    props,
    "code",
    "lang",
    "codeblock",
    "components",
    "highlighter",
  );
  const highlighter = createMemo(
    () =>
      props.highlighter ??
      createHighlights({
        ...rest,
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

/** Creates a code block component bound to one highlighter. */
export function createServerCodeBlock(options: {
  highlighter: Highlighter;
}): Component<Omit<DynamicCodeblockProps, "highlighter">> {
  return createDynamicCodeBlock(options);
}
