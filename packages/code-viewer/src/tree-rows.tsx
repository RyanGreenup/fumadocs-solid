import type { JSX } from "@solidjs/web";
import type { TreeItemData } from "@ui-sdk/solid/tree";

import { ChevronRight, File, Folder, FolderOpen } from "@lucide/solid";
import {
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
} from "@ui-sdk/solid/tree";
import { For, Show } from "solid-js";

/** The rows of one level of the tree, and the levels below them. */
function TreeRows(props: {
  readonly items: readonly TreeItemData[];
}): JSX.Element {
  return (
    <For each={props.items}>
      {(item) => (
        <TreeItem
          value={item.value}
          branch={item.children !== undefined}
          class="group/row outline-hidden"
        >
          <TreeItemLabel class="flex cursor-pointer items-center gap-1.5 py-0.5 pr-2 pl-[calc(var(--tree-level)*0.75rem)] text-sm text-fd-muted-foreground select-none group-focus-visible/row:outline-2 group-focus-visible/row:-outline-offset-2 group-focus-visible/row:outline-fd-ring hover:bg-fd-accent hover:text-fd-accent-foreground data-selected:bg-fd-primary/10 data-selected:text-fd-primary [&_svg]:size-4 [&_svg]:shrink-0">
            {(state) => (
              <Show
                when={item.children}
                fallback={
                  <>
                    <File aria-hidden="true" class="ml-5.5" />
                    <span class="truncate">{item.label}</span>
                  </>
                }
              >
                <TreeItemIndicator class="transition-transform data-expanded:rotate-90">
                  <ChevronRight aria-hidden="true" />
                </TreeItemIndicator>
                <Show
                  when={state.expanded}
                  fallback={<Folder aria-hidden="true" />}
                >
                  <FolderOpen aria-hidden="true" />
                </Show>
                <span class="truncate">{item.label}</span>
              </Show>
            )}
          </TreeItemLabel>
          <Show when={item.children}>
            {(children) => (
              <TreeGroup>
                <TreeRows items={children()} />
              </TreeGroup>
            )}
          </Show>
        </TreeItem>
      )}
    </For>
  );
}

export { TreeRows };
