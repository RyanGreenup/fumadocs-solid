import type { JSX } from "@solidjs/web";
import type { Element, ElementContent, Root } from "hast";

import githubDark from "@pierre/highlights/themes/github-dark";
import githubLight from "@pierre/highlights/themes/github-light";
import { createHighlights } from "fumadocs-core/highlight/highlights";
import { CodeBlock, Pre as CodePre } from "fumadocs-ui/components/codeblock";
import { createDynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock.core";
import { type Components, toJsx } from "fumadocs-ui/hast";
import defaultMdxComponents from "fumadocs-ui/mdx";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import remend from "remend";
import { createMemo, For } from "solid-js";
import { unified } from "unified";

// Import the themes here so CLI installs add `@pierre/highlights`, an optional peer of `fumadocs-core`.
const DynamicCodeBlock = createDynamicCodeBlock({
  highlighter: createHighlights({
    themes: { light: githubLight, dark: githubDark },
  }),
});
const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype);

const components: Partial<Components> = {
  ...defaultMdxComponents,
  a: (props) => {
    const url =
      typeof props.href === "string"
        ? URL.parse(props.href, "https://docs.invalid/")
        : null;
    if (!url || !/^(?:https?|mailto|tel):$/.test(url.protocol))
      return <span>{props.children}</span>;
    return <defaultMdxComponents.a {...props} />;
  },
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
export function Markdown(props: { text: string; live: boolean }) {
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

function Block(props: { text: string; live: boolean }) {
  const live = createMemo(() => props.live);
  const rendered = createMemo(
    (previous?: { node: JSX.Element; words: number }) => {
      const text = live()
        ? remend(props.text, { linkMode: "text-only" })
        : props.text;
      const tree = processor.runSync(processor.parse(text));
      const words = live() ? animateWords(tree, previous?.words ?? 0) : 0;
      const node = toJsx(tree, {
        components: live() ? liveComponents : components,
      });
      return { node, words };
    },
  );

  return <>{rendered().node}</>;
}

const listItem = /^(?:[-*+]|\d{1,9}[.)])\s/;

/**
 * Split top-level blocks at blank lines.
 *
 * Continue blocks through code fences, indented lines, and list items.
 */
export function splitBlocks(text: string): string[] {
  const blocks: string[] = [];
  let block = "";
  let fence: string | undefined;
  let blank = false;
  let inList = false;

  for (const line of text.split("\n")) {
    if (fence) {
      block += `\n${line}`;
      const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(line)?.[1];
      if (close && close[0] === fence[0] && close.length >= fence.length)
        fence = undefined;
      continue;
    }

    if (line.trim().length === 0) {
      blank = true;
      continue;
    }

    const indented = /^\s/.test(line);
    if (block.length === 0) {
      block = line;
    } else if (blank && !indented && !(inList && listItem.test(line))) {
      blocks.push(block);
      block = line;
    } else {
      block += blank ? `\n\n${line}` : `\n${line}`;
    }

    if (!indented) inList = listItem.test(line);
    blank = false;
    fence = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
  }

  if (block.length > 0) blocks.push(block);
  return blocks;
}

function Pre(props: { node?: Element }) {
  const code = codeOf(props.node);
  if (!code) return null;
  const classes = Array.isArray(code.classes)
    ? code.classes.join(" ")
    : code.classes;
  const lang = /language-(\S+)/.exec(String(classes))?.[1] ?? "text";

  return <DynamicCodeBlock lang={lang} code={code.text} />;
}

function LivePre(props: { node?: Element }) {
  const code = codeOf(props.node);
  if (!code) return null;

  return (
    <CodeBlock class="my-0">
      <CodePre>
        <code>{code.text}</code>
      </CodePre>
    </CodeBlock>
  );
}

function codeOf(pre: Element | undefined) {
  const code = pre?.children[0];
  if (code?.type !== "element" || code.tagName !== "code") return;
  const text = code.children[0];
  if (text?.type === "text")
    return { text: text.value.trimEnd(), classes: code.properties.className };
}

// Rebuilding a live block must not restart animations on earlier words.
function animateWords(tree: Root, previous: number) {
  let count = 0;
  const split = (parent: Root | Element) => {
    for (let i = 0; i < parent.children.length; i++) {
      const node = parent.children[i];
      if (node.type === "element" && node.tagName !== "pre") split(node);
      if (node.type !== "text" || !node.value) continue;

      const tokens = node.value.split(/(?=\s)/);
      const skip = Math.max(0, previous - count);
      count += tokens.length;
      if (skip >= tokens.length) continue;
      const words: ElementContent[] = [];
      if (skip)
        words.push({ type: "text", value: tokens.slice(0, skip).join("") });
      for (let j = skip; j < tokens.length; j++) {
        words.push({
          type: "element",
          tagName: "span",
          properties: { className: ["motion-safe:animate-fd-fade-in"] },
          children: [{ type: "text", value: tokens[j] }],
        });
      }

      parent.children.splice(i, 1, ...words);
      i += words.length - 1;
    }
  };

  split(tree);
  return count;
}
