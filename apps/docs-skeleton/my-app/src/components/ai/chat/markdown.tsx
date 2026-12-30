import type { JSX } from "@solidjs/web";
import type { Components } from "fumadocs-ui/hast";

import { toJsx } from "fumadocs-ui/hast";
import defaultMdxComponents from "fumadocs-ui/mdx";
import remend from "remend";
import { createMemo, For, Show } from "solid-js";

import { splitBlocks } from "./blocks";
import { LivePre, Pre } from "./code";
import { animateWords, parseMarkdown } from "./tree";

function isSafeLink(href: unknown): boolean {
  const url =
    typeof href === "string"
      ? URL.parse(href, "https://docs.invalid/")
      : undefined;
  return /^(?:https?|mailto|tel):$/u.test(url?.protocol ?? "");
}

const components: Partial<Components> = {
  ...defaultMdxComponents,
  a: (props) => (
    <Show
      when={isSafeLink(props.href)}
      fallback={<span>{props.children}</span>}
    >
      <defaultMdxComponents.a {...props} />
    </Show>
  ),
  pre: Pre,
  img: "img",
};
// Highlight code once its block settles.
const liveComponents: Partial<Components> = { ...components, pre: LivePre };

/**
 * Render a Markdown answer.
 *
 * While `live`, only the last block uses live rendering and repairs incomplete syntax.
 */
function Markdown(props: { text: string; live: boolean }): JSX.Element {
  const blocks = createMemo(() => splitBlocks(props.text));

  return (
    <div class="prose prose-sm prose-no-margin">
      <For each={blocks()} keyed={false}>
        {(block, index) => (
          <Block
            text={block()}
            live={props.live && index === blocks().length - 1}
          />
        )}
      </For>
    </div>
  );
}

function Block(props: { text: string; live: boolean }): JSX.Element {
  const live = createMemo(() => props.live);
  const rendered = createMemo(
    (previous?: { node: JSX.Element; words: number }) => {
      const text = live()
        ? remend(props.text, { linkMode: "text-only" })
        : props.text;
      const tree = parseMarkdown(text);
      const words = live() ? animateWords(tree, previous?.words ?? 0) : 0;
      const node = toJsx(tree, {
        components: live() ? liveComponents : components,
      });
      return { node, words };
    },
  );

  return <>{rendered().node}</>;
}

export { Markdown };
