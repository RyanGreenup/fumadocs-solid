import type { JSX } from "@solidjs/web";

import { Dialog, DialogBackdrop, DialogContent } from "@ui-sdk/solid/dialog";
import { cn } from "cn";
import { Show } from "solid-js";

import type { CodeViewerProps } from "./types";

import { createViewerState } from "./create-viewer-state";
import { frame, notice } from "./styles";
import { useViewerShortcuts } from "./use-viewer-shortcuts";
import { ViewerBody } from "./viewer-body";

const DEFAULT_HEIGHT = 460;

/**
 * Display a file tree beside the selected source with a draggable divider.
 *
 * Every directory starts expanded.
 */
function CodeViewer(props: CodeViewerProps): JSX.Element {
  const viewer = createViewerState(props);
  const focusKeys = useViewerShortcuts(props, viewer);

  /** Marks whichever root currently holds the body, for the focus shortcut. */
  const focusAttribute = (holdsBody: boolean): string | undefined =>
    props.focusHotkey !== false && holdsBody ? "" : undefined;

  return (
    <Dialog open={viewer.fullscreen()} onOpenChange={viewer.setFullscreen}>
      <div
        ref={viewer.setViewerRef}
        class={cn("flex", frame, props.class)}
        data-code-viewer-focus-hotkey={focusAttribute(!viewer.fullscreen())}
        aria-keyshortcuts={focusKeys()}
        style={{ height: `${props.height ?? DEFAULT_HEIGHT}px` }}
      >
        {/* The inline box keeps its height in fullscreen, so the page does not reflow. */}
        <Show
          when={!viewer.fullscreen()}
          fallback={<p class={notice}>Shown fullscreen.</p>}
        >
          <ViewerBody viewer={viewer} options={props} />
        </Show>
      </div>

      <DialogBackdrop class="fixed inset-0 z-50 bg-fd-overlay backdrop-blur-xs" />
      <DialogContent
        ref={viewer.setDialogRef}
        aria-label={`${viewer.label()} files, fullscreen`}
        class={cn(
          "fixed inset-4 z-50 m-0 size-auto max-h-none max-w-none p-0 shadow-2xl focus-visible:outline-hidden",
          frame,
        )}
        data-code-viewer-focus-hotkey={focusAttribute(viewer.fullscreen())}
      >
        <Show when={viewer.fullscreen()}>
          <ViewerBody viewer={viewer} options={props} />
        </Show>
      </DialogContent>
    </Dialog>
  );
}

export { CodeViewer };
