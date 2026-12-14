import type { Highlighter } from "fumadocs-core/highlight";
import type { HighlighterCore } from "shiki";

import { type ComponentProps, dynamic } from "@solidjs/web";
import {
  createShikiHighlighter,
  type ShikiHighlighterOptions,
} from "fumadocs-core/highlight/shiki";
import { createMemo, Loading, omit } from "solid-js";

import { CodeBlock, type CodeBlockProps, Pre } from "@/components/codeblock";
import { type Components, toJsx } from "@/hast";
import { cn } from "@/utils/cn";

export interface DynamicCodeblockProps {
  highlighter:
    | HighlighterCore
    | (() => HighlighterCore | PromiseLike<HighlighterCore>);
  lang: string;
  code: string;
  /** Props for the default `pre` renderer. */
  codeblock?: CodeBlockProps;
  /** Show plain code while the language loads. Defaults to true. */
  wrapInSuspense?: boolean;
  options: ShikiHighlighterOptions & { components?: Partial<Components> };
}

type BlockProps = Omit<DynamicCodeblockProps, "highlighter" | "options">;

export function createDynamicCodeBlock({
  highlighter,
}: {
  highlighter: Highlighter;
}) {
  return function DynamicCodeBlock(props: BlockProps) {
    return <Base {...props} highlighter={highlighter} />;
  };
}

export function DynamicCodeBlock(props: DynamicCodeblockProps) {
  const instance = createMemo(() => {
    const { components, ...options } = props.options;
    return createShikiHighlighter(props.highlighter, {
      defaultColor: false,
      ...options,
    });
  });
  return (
    <Base
      {...omit(props, "highlighter", "options")}
      highlighter={instance()}
      components={props.options.components}
    />
  );
}

function Base(
  props: BlockProps & {
    highlighter: Highlighter;
    components?: Partial<Components>;
  },
) {
  function DefaultPre(pre: ComponentProps<"pre">) {
    return (
      <CodeBlock
        {...(omit(pre, "children", "ref") as CodeBlockProps)}
        {...props.codeblock}
        class={cn("my-0", pre.class, props.codeblock?.class)}
      >
        <Pre ref={pre.ref}>{pre.children}</Pre>
      </CodeBlock>
    );
  }

  function Highlighted() {
    // Serialize the tree, not the language loader: hydration can render it
    // without loading a second copy of the grammar in the browser.
    const tree = createMemo(() => {
      const { highlighter, code, lang } = props;
      const highlight = () => highlighter.codeToHast(code, { lang });
      return highlighter.loadLanguage
        ? highlighter.loadLanguage(lang).then(highlight)
        : highlight();
    });
    return (
      <>
        {toJsx(tree(), {
          components: { pre: DefaultPre, ...props.components },
        })}
      </>
    );
  }

  function Placeholder() {
    const Container = dynamic(() => props.components?.pre ?? DefaultPre);
    const Code = dynamic(() => props.components?.code ?? "code");
    return (
      <Container>
        <Code>
          {props.code.split("\n").map((line, index) => (
            <>
              {index > 0 && "\n"}
              <span class="line">{line}</span>
            </>
          ))}
        </Code>
      </Container>
    );
  }

  return (
    <>
      {props.wrapInSuspense !== false && props.highlighter.loadLanguage ? (
        <Loading fallback={<Placeholder />}>
          <Highlighted />
        </Loading>
      ) : (
        <Highlighted />
      )}
    </>
  );
}
