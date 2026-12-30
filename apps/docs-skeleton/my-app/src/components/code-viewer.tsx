import type { CodeViewerProps } from "@ryangreenup/code-viewer";
import type { JSX } from "@solidjs/web";

import githubDark from "@pierre/highlights/themes/github-dark";
import githubLight from "@pierre/highlights/themes/github-light";
import { CodeViewer as Viewer } from "@ryangreenup/code-viewer";
import { createHighlights } from "fumadocs-core/highlight/highlights";
import { createDynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock.core";

import { cn } from "../lib/cn";

const DynamicCodeBlock = createDynamicCodeBlock({
  highlighter: createHighlights({
    themes: { light: githubLight, dark: githubDark },
  }),
});

/** A bare `pre`: the viewer draws its own frame, header and line numbers. */
const components = { pre: "pre" } as const;

/**
 * A file tree beside the selected file, highlighted by its `language`, for
 * MDX. Import the files with `?raw` to show real ones.
 */
function CodeViewer(props: Omit<CodeViewerProps, "renderCode">): JSX.Element {
  return (
    <Viewer
      {...props}
      class={cn("my-6", props.class)}
      renderCode={(file) => (
        <DynamicCodeBlock
          lang={file.language ?? "text"}
          code={file.content}
          components={components}
        />
      )}
    />
  );
}

export const codeViewerComponents = { CodeViewer };
