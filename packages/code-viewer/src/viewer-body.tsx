import type { JSX } from "@solidjs/web";

import { Resizable, ResizableHandle } from "@ui-sdk/solid/resizable";

import type { ViewerState } from "./create-viewer-state";
import type { CodeViewerProps } from "./types";

import { CodePanel } from "./code-panel";
import { handle } from "./styles";
import { TreePanel } from "./tree-panel";

/**
 * The tree beside the code. It mounts in either the inline root or the
 * fullscreen dialog, and takes its state from above so both places share it.
 */
function ViewerBody(props: {
  readonly viewer: ViewerState;
  /** The viewer's own props. */
  readonly options: CodeViewerProps;
}): JSX.Element {
  return (
    <Resizable
      class="size-full"
      layout={props.viewer.paneLayout()}
      onLayoutChange={props.viewer.setPaneLayout}
    >
      <TreePanel
        viewer={props.viewer}
        followToggle={props.options.followToggle === true}
      />
      <ResizableHandle class={handle} aria-label="Resize the file tree" />
      <CodePanel viewer={props.viewer} options={props.options} />
    </Resizable>
  );
}

export { ViewerBody };
