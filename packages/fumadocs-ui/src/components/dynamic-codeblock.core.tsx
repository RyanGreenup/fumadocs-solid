import type { ComponentProps, JSX } from "@solidjs/web";
import type { Highlighter } from "fumadocs-core/highlight";
import type { Root } from "hast";
import type { Component } from "solid-js";

import { dynamic } from "@solidjs/web";
import { createMemo, For, Loading, omit, Show } from "solid-js";

import type { CodeBlockProps } from "@/components/codeblock";
import type { Components } from "@/hast";

import { CodeBlock, Pre } from "@/components/codeblock";
import { toJsx } from "@/hast";
import { cn } from "@/utils/cn";

interface DynamicCodeblockProps {
  highlighter: Highlighter;
  lang: string;
  code: string;
  /** Props for the default `pre` renderer. */
  codeblock?: CodeBlockProps;
  /** Show plain code while the language loads. Defaults to true. */
  wrapInSuspense?: boolean;
  /** Components to render the highlighted code with. */
  components?: Partial<Components>;
}

/** What a highlighted `pre` needs here. Its other attributes pass through the spread. */
type PreProps = Pick<
  ComponentProps<"pre">,
  "ref" | "children" | "class" | "style"
>;

/** Creates a code block component bound to one highlighter. */
function createDynamicCodeBlock({
  highlighter,
}: {
  highlighter: Highlighter;
}): Component<Omit<DynamicCodeblockProps, "highlighter">> {
  return (props) => <DynamicCodeBlock {...props} highlighter={highlighter} />;
}

/**
 * Highlights code in the browser, showing it plain while the language loads.
 */
function DynamicCodeBlock(props: DynamicCodeblockProps): JSX.Element {
  function DefaultPre(pre: PreProps): JSX.Element {
    const rest = omit(pre, "children", "ref");
    return (
      <CodeBlock
        {...rest}
        {...props.codeblock}
        class={cn("my-0", pre.class, props.codeblock?.class)}
      >
        <Pre ref={pre.ref}>{pre.children}</Pre>
      </CodeBlock>
    );
  }

  function Highlighted(): JSX.Element {
    // Serialize the tree, not the language loader: hydration can render it
    // without loading a second copy of the grammar in the browser.
    const tree = createMemo(() => {
      const { highlighter, code, lang } = props;
      const highlight = (): Root => highlighter.codeToHast(code, { lang });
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

  function Placeholder(): JSX.Element {
    const Container = dynamic(() => props.components?.pre ?? DefaultPre);
    const Code = dynamic(() => props.components?.code ?? "code");
    return (
      <Container>
        <Code>
          <For each={props.code.split("\n")}>
            {(line, index) => (
              <>
                {index() > 0 && "\n"}
                <span class="line">{line}</span>
              </>
            )}
          </For>
        </Code>
      </Container>
    );
  }

  return (
    <>
      <Show
        when={props.wrapInSuspense !== false && props.highlighter.loadLanguage}
        fallback={<Highlighted />}
      >
        <Loading fallback={<Placeholder />}>
          <Highlighted />
        </Loading>
      </Show>
    </>
  );
}

export type { DynamicCodeblockProps };
export { createDynamicCodeBlock, DynamicCodeBlock };
