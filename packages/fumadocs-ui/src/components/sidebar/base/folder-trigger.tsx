import type { JSX, ComponentProps } from "@solidjs/web";

import { ChevronDown } from "@lucide/solid";
import { CollapsibleTrigger } from "@ui-sdk/solid/collapsible";
import { TreeItemIndicator, TreeItemLabel } from "@ui-sdk/solid/tree";
import { Show, useContext, omit } from "solid-js";

import { cn } from "@/utils/cn";

import { useOwnFolder, SidebarTreeContext } from "./context";
import { useCursor, cursorClass } from "./tree";

/** The arrow that points down while its folder is open. */
function FolderChevron(): JSX.Element {
  const folder = useOwnFolder();
  return (
    <ChevronDown
      data-icon
      class={cn(
        "ms-auto transition-transform",
        !folder.open && "-rotate-90 rtl:rotate-90",
      )}
    />
  );
}

/** The chevron of a folder that can collapse, as the tree's own expand button. */
function TreeChevron(): JSX.Element {
  const folder = useOwnFolder();
  return (
    <Show when={folder.collapsible}>
      <TreeItemIndicator class="ms-auto inline-flex">
        <FolderChevron />
      </TreeItemIndicator>
    </Show>
  );
}

type FolderTriggerProps = Omit<
  ComponentProps<typeof CollapsibleTrigger>,
  "children"
> & {
  children?: JSX.Element;
};

/** The name of a folder without an index page, which opens and closes it. */
function SidebarFolderTrigger(props: FolderTriggerProps): JSX.Element {
  const folder = useOwnFolder();
  const isTree = useContext(SidebarTreeContext) !== false;
  const rest = omit(props, "children");
  return (
    <Show
      when={isTree && folder.value !== undefined}
      fallback={
        <Show when={folder.collapsible} fallback={<FolderLabel {...props} />}>
          <CollapsibleTrigger {...rest}>
            {props.children}
            <FolderChevron />
          </CollapsibleTrigger>
        </Show>
      }
    >
      <TreeFolderTrigger {...props} />
    </Show>
  );
}

type FolderLabelProps = Pick<
  FolderTriggerProps,
  "children" | "class" | "render" | "style"
>;

/** Resolves a class and style that may depend on the state of the folder. */
function useFolderLook(props: FolderLabelProps): {
  class: JSX.ClassValue;
  style: string | JSX.CSSProperties | undefined;
} {
  const folder = useOwnFolder();
  const state = {
    get open() {
      return folder.open;
    },
    get disabled() {
      return !folder.collapsible;
    },
  };
  return {
    get class() {
      return typeof props.class === "function"
        ? props.class(state)
        : props.class;
    },
    get style() {
      return typeof props.style === "function"
        ? props.style(state)
        : props.style;
    },
  };
}

/** The name of a folder that stays open. Other attributes pass through the spread. */
function FolderLabel(props: FolderLabelProps): JSX.Element {
  const look = useFolderLook(props);
  const rest = omit(props, "children", "class", "render", "style");
  return (
    <div {...rest} class={look.class} style={look.style}>
      {props.children}
    </div>
  );
}

function TreeFolderTrigger(props: FolderLabelProps): JSX.Element {
  const folder = useOwnFolder();
  const cursor = useCursor(() => folder.value);
  const look = useFolderLook(props);
  return (
    <TreeItemLabel
      data-cursor={cursor()}
      class={cn(look.class, cursorClass)}
      style={look.style}
      onClick={() => {
        if (folder.collapsible) {
          folder.setOpen((prev) => !prev);
        }
      }}
    >
      {props.children}
      <TreeChevron />
    </TreeItemLabel>
  );
}

export { TreeChevron, FolderChevron, useFolderLook, SidebarFolderTrigger };
