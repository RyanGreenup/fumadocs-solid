import type {
  Highlighter,
  HighlightHastOptions,
} from "fumadocs-core/highlight";

import {
  defaultShikiFactory,
  wasmShikiFactory,
} from "fumadocs-core/highlight/shiki/full";
import { createMemo } from "solid-js";

import type { Components } from "@/hast";

import type { CodeBlockProps } from "./codeblock";

import {
  createDynamicCodeBlock,
  DynamicCodeBlock,
} from "./dynamic-codeblock.core";

export type ServerCodeBlockProps = HighlightHastOptions & {
  code: string;
  components?: Partial<Components>;
  /** Props for the default `pre` renderer. */
  codeblock?: CodeBlockProps;
};

export function ServerCodeBlock(props: ServerCodeBlockProps) {
  const options = createMemo(() => {
    const { code, lang, codeblock, engine, ...options } = props;
    return "theme" in options || "themes" in options
      ? options
      : { ...options, themes: { light: "github-light", dark: "github-dark" } };
  });

  return (
    <DynamicCodeBlock
      code={props.code}
      lang={props.lang}
      codeblock={props.codeblock}
      highlighter={
        props.engine === "oniguruma"
          ? () => wasmShikiFactory.getOrInit()
          : () => defaultShikiFactory.getOrInit()
      }
      options={options()}
    />
  );
}

export function createServerCodeBlock(options: { highlighter: Highlighter }) {
  return createDynamicCodeBlock(options);
}
