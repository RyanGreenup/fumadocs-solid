import type { JSX } from "@solidjs/web";
import type { Element } from "hast";

import githubDark from "@pierre/highlights/themes/github-dark";
import githubLight from "@pierre/highlights/themes/github-light";
import { createHighlights } from "fumadocs-core/highlight/highlights";
import { CodeBlock, Pre as CodePre } from "fumadocs-ui/components/codeblock";
import { createDynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock.core";
import { Show } from "solid-js";

// Import the themes here so CLI installs add `@pierre/highlights`, an optional peer of `fumadocs-core`.
const DynamicCodeBlock = createDynamicCodeBlock({
  highlighter: createHighlights({
    themes: { light: githubLight, dark: githubDark },
  }),
});
interface Code {
  text: string;
  lang: string;
}

function codeOf(pre: Element | undefined): Code | undefined {
  const code = pre?.children[0];
  if (code?.type !== "element" || code.tagName !== "code") {
    return undefined;
  }
  const [text] = code.children;
  if (text?.type !== "text") {
    return undefined;
  }
  const { className } = code.properties;
  const classes = Array.isArray(className) ? className.join(" ") : className;
  const lang = /language-(?<lang>\S+)/u.exec(String(classes))?.groups?.lang;
  return { text: text.value.trimEnd(), lang: lang ?? "text" };
}

/** A highlighted code block. */
export function Pre(props: { node?: Element }): JSX.Element {
  return (
    <Show when={codeOf(props.node)}>
      {(code) => <DynamicCodeBlock lang={code().lang} code={code().text} />}
    </Show>
  );
}

/** A code block that is still being written, without highlighting. */
export function LivePre(props: { node?: Element }): JSX.Element {
  return (
    <Show when={codeOf(props.node)}>
      {(code) => (
        <CodeBlock class="my-0">
          <CodePre>
            <code>{code().text}</code>
          </CodePre>
        </CodeBlock>
      )}
    </Show>
  );
}
