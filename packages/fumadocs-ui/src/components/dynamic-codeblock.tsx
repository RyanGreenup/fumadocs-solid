import { defaultShikiFactory } from "fumadocs-core/highlight/shiki/full";

import * as Base from "./dynamic-codeblock.core";

export type DynamicCodeblockProps = Omit<
  Base.DynamicCodeblockProps,
  "highlighter" | "options"
> & {
  options?: Base.DynamicCodeblockProps["options"];
};

const defaultOptions = {
  themes: { light: "github-light", dark: "github-dark" },
};

export function DynamicCodeBlock(props: DynamicCodeblockProps) {
  return (
    <Base.DynamicCodeBlock
      {...props}
      highlighter={() => defaultShikiFactory.getOrInit()}
      options={props.options ?? defaultOptions}
    />
  );
}
