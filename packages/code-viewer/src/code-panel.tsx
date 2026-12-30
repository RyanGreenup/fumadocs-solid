import type { JSX } from "@solidjs/web";

import { BookOpen } from "@lucide/solid";
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@ui-sdk/solid/resizable";
import { useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { Toggle } from "@ui-sdk/solid/toggle";
import { Show } from "solid-js";

import type { ViewerState } from "./create-viewer-state";
import type { CodeViewerProps, ScaffoldFile } from "./types";

import { MAX_GUIDE_HEIGHT, MIN_GUIDE_HEIGHT } from "./create-viewer-state";
import { GUIDE_HOTKEY } from "./hotkeys";
import { chip, handle, notice, panelHeader } from "./styles";

interface PanelProps {
  readonly viewer: ViewerState;
  /** The viewer's own props, for the `renderCode` and `guide` slots. */
  readonly options: CodeViewerProps;
}

type FileProps = PanelProps & { readonly file: ScaffoldFile };

/** Number the lines of a file, ignoring one trailing newline. */
function lineNumbers(content: string): string {
  return content
    .replace(/\n$/u, "")
    .split("\n")
    .map((_line, index) => index + 1)
    .join("\n");
}

/** The source and its line numbers, scrolling together. */
function SourceBody(props: FileProps): JSX.Element {
  return (
    <div class="flex min-h-0 flex-1 overflow-auto bg-fd-background font-mono text-[0.8125rem] leading-5 [&_pre]:m-0 [&_pre]:py-3">
      <pre
        class="sticky left-0 shrink-0 border-r border-fd-border bg-fd-background px-3 text-right text-fd-muted-foreground/70 select-none"
        aria-hidden="true"
      >
        {lineNumbers(props.file.content)}
      </pre>
      <div class="min-w-0 flex-1 [&_pre]:w-max [&_pre]:min-w-full [&_pre]:px-3">
        {props.options.renderCode?.(props.file) ?? (
          <pre>
            <code>{props.file.content}</code>
          </pre>
        )}
      </div>
    </div>
  );
}

/** The path of the file on show, its language, and the guide button. */
function CodeHeader(props: FileProps): JSX.Element {
  const guideHint = useShortcutHint(GUIDE_HOTKEY);

  return (
    <div class={panelHeader}>
      <span class="mr-auto truncate font-mono text-xs">{props.file.path}</span>
      <Show when={props.file.language}>
        <span class="text-xs text-fd-muted-foreground">
          {props.file.language}
        </span>
      </Show>
      <Show when={props.viewer.guide.present()}>
        <Toggle
          class={chip}
          pressed={props.viewer.guide.open()}
          onPressedChange={props.viewer.guide.toggle}
          aria-keyshortcuts={guideHint.ariaKeyshortcuts()}
          title={`Guide: notes on the file on show (${guideHint.text()})`}
        >
          <BookOpen aria-hidden="true" />
          Guide
        </Toggle>
      </Show>
    </div>
  );
}

/** The source above its guide, with a divider that also closes the guide. */
function GuideSplit(props: FileProps): JSX.Element {
  return (
    <Resizable
      orientation="vertical"
      class="min-h-0 flex-1"
      controller={props.viewer.guide.controller}
      layout={props.viewer.guide.layout()}
      onLayoutChange={props.viewer.guide.setLayout}
    >
      <ResizablePanel
        minSize={100 - MAX_GUIDE_HEIGHT}
        class="flex min-h-0 flex-col"
      >
        <SourceBody {...props} />
      </ResizablePanel>
      <ResizableHandle class={handle} aria-label="Resize the guide" />
      <ResizablePanel
        collapsible
        minSize={MIN_GUIDE_HEIGHT}
        maxSize={MAX_GUIDE_HEIGHT}
        class="overflow-auto bg-fd-card"
      >
        <Show
          when={props.file.guide?.() ?? props.options.guide?.()}
          fallback={<p class={notice}>No notes for this file.</p>}
        >
          {(guide) => <div class="p-4 text-sm leading-6">{guide()}</div>}
        </Show>
      </ResizablePanel>
    </Resizable>
  );
}

/** The code pane: the file on show, and its guide when there is one. */
function CodePanel(props: PanelProps): JSX.Element {
  return (
    <ResizablePanel class="flex min-w-0 flex-col">
      <Show
        when={props.viewer.activeFile()}
        fallback={<p class={notice}>Select a file to see its contents.</p>}
      >
        {(file) => (
          <>
            <CodeHeader {...props} file={file()} />
            <Show
              when={props.viewer.guide.present()}
              fallback={<SourceBody {...props} file={file()} />}
            >
              <GuideSplit {...props} file={file()} />
            </Show>
          </>
        )}
      </Show>
    </ResizablePanel>
  );
}

export { CodePanel };
