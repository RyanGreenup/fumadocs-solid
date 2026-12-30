import type { JSX } from "@solidjs/web";

import { ResizablePanel } from "@ui-sdk/solid/resizable";
import { Tree } from "@ui-sdk/solid/tree";

import type { ViewerState } from "./create-viewer-state";

import { TreeHeader } from "./tree-header";
import { TreeRows } from "./tree-rows";

const MIN_TREE_WIDTH = 12;
const MAX_TREE_WIDTH = 60;

/** The tree pane: the buttons, then the file tree. */
function TreePanel(props: {
  readonly viewer: ViewerState;
  readonly followToggle: boolean;
}): JSX.Element {
  return (
    <ResizablePanel
      minSize={MIN_TREE_WIDTH}
      maxSize={MAX_TREE_WIDTH}
      class="flex min-w-0 flex-col bg-fd-card"
    >
      <TreeHeader viewer={props.viewer} followToggle={props.followToggle} />
      <Tree
        aria-label={`${props.viewer.label()} files`}
        class="min-h-0 flex-1 overflow-auto py-1"
        // Pressing a directory selects it too; showPath keeps the file on show.
        // oxlint-disable-next-line unicorn/no-null -- ui-sdk spells "nothing selected" as null
        value={props.viewer.activePath() ?? null}
        onValueChange={props.viewer.showPath}
        expanded={props.viewer.expanded()}
        onExpandedChange={props.viewer.setExpanded}
        onHighlight={props.viewer.highlight}
      >
        <TreeRows items={props.viewer.items()} />
      </Tree>
    </ResizablePanel>
  );
}

export { TreePanel };
