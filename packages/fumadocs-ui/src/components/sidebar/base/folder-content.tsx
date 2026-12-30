import type { ComponentProps, JSX } from "@solidjs/web";

import { CollapsiblePanel } from "@ui-sdk/solid/collapsible";
import { TreeGroup } from "@ui-sdk/solid/tree";
import { useContext, Show, omit } from "solid-js";

import { cn } from "@/utils/cn";

import { SidebarTreeContext } from "./context";
import { useFolderLook } from "./folder-trigger";

type FolderContentProps = Omit<
  ComponentProps<typeof CollapsiblePanel>,
  "children"
> & {
  children?: JSX.Element;
};

/** The items of a folder, shown while it is open. */
function SidebarFolderContent(props: FolderContentProps): JSX.Element {
  const isTree = useContext(SidebarTreeContext) !== false;
  return (
    <Show
      when={isTree}
      fallback={
        <CollapsiblePanel
          {...props}
          class={(state) =>
            cn(
              "overflow-hidden h-(--collapsible-panel-height) transition-[height,opacity] data-starting-style:opacity-0 data-starting-style:h-0 data-ending-style:h-0 data-ending-style:opacity-0",
              typeof props.class === "function"
                ? props.class(state)
                : props.class,
            )
          }
        />
      }
    >
      <TreeFolderContent {...props} />
    </Show>
  );
}

function TreeFolderContent(props: FolderContentProps): JSX.Element {
  const look = useFolderLook(omit(props, "render"));
  const rest = omit(props, "class", "children");
  return (
    <TreeGroup
      {...(rest as object)}
      class={cn(
        "overflow-hidden h-(--tree-group-height) transition-[height,opacity] data-starting-style:opacity-0 data-starting-style:h-0 data-ending-style:h-0 data-ending-style:opacity-0",
        look.class,
      )}
    >
      {props.children}
    </TreeGroup>
  );
}

export { SidebarFolderContent };
