import type { ComponentProps, JSX } from "@solidjs/web";

import { Collapsible } from "@ui-sdk/solid/collapsible";
import { TreeItem } from "@ui-sdk/solid/tree";
import { Show, omit, createMemo, createSignal } from "solid-js";

import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";

import type { FolderState } from "./context";

import { useTree, useFolderDepth, FolderContext, useSidebar } from "./context";
import { useTreeValue, treeRowClass } from "./tree";

type SidebarFolderProps = ComponentProps<"div"> & {
  active?: boolean;
  defaultOpen?: boolean;
  collapsible?: boolean;
  /** The folder's value in the sidebar tree. */
  value?: string;
  /** Plain-text name, for typeahead in the sidebar tree. */
  label?: string;
};

/** A folder of the sidebar, which joins the page tree when it has a `value`. */
function SidebarFolder(props: SidebarFolderProps): JSX.Element {
  const value = useTreeValue(() => props.value);
  return (
    <Show when={value} keyed fallback={<PlainFolder {...props} />}>
      {(id) => <TreeFolder {...props} value={id} />}
    </Show>
  );
}

function TreeFolder(
  props: SidebarFolderProps & { value: string },
): JSX.Element {
  const tree = useTree();
  const depth = useFolderDepth() + 1;
  const isOpen = (): boolean => tree.expanded().includes(props.value);
  const rest = omit(
    props,
    "active",
    "defaultOpen",
    "collapsible",
    "children",
    "value",
    "label",
  );
  function setOpen(value: boolean | ((prev: boolean) => boolean)): boolean {
    const prev = isOpen();
    const next = typeof value === "function" ? value(prev) : value;
    if (next !== prev) {
      tree.setExpanded(
        next
          ? [...tree.expanded(), props.value]
          : tree.expanded().filter((v) => v !== props.value),
      );
    }
    return next;
  }
  const context: FolderState = {
    get open() {
      return isOpen();
    },
    setOpen,
    depth,
    get collapsible() {
      return props.collapsible !== false;
    },
    get value() {
      return props.value;
    },
  };
  return (
    <TreeItem
      value={props.value}
      label={props.label}
      branch
      {...(rest as object)}
      class={cn(treeRowClass, props.class)}
      style={definedStyle(props.style)}
    >
      <FolderContext value={context}>{props.children}</FolderContext>
    </TreeItem>
  );
}

function PlainFolder(props: SidebarFolderProps): JSX.Element {
  const sidebar = useSidebar();
  const depth = useFolderDepth() + 1;
  const rest = omit(
    props,
    "active",
    "defaultOpen",
    "collapsible",
    "children",
    "value",
    "label",
  );
  const defaultOpen = createMemo(
    () =>
      props.collapsible === false ||
      props.active === true ||
      (props.defaultOpen ?? sidebar.defaultOpenLevel >= depth),
  );
  // Opening a new branch should not collapse the previous one.
  const [open, setOpen] = createSignal<boolean>(
    (prev) => defaultOpen() || Boolean(prev),
  );
  const context: FolderState = {
    get open() {
      return open();
    },
    setOpen,
    depth,
    get collapsible() {
      return props.collapsible !== false;
    },
  };

  return (
    <Collapsible
      open={open()}
      onOpenChange={(value) => {
        setOpen(value);
      }}
      disabled={!context.collapsible}
      {...rest}
      style={definedStyle(props.style)}
    >
      <FolderContext value={context}>{props.children}</FolderContext>
    </Collapsible>
  );
}

export { SidebarFolder };
