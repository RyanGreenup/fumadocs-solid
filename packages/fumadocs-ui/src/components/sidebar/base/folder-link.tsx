import type { JSX } from "@solidjs/web";

import { TreeItemLabel } from "@ui-sdk/solid/tree";
import { useContext, Show, omit } from "solid-js";

import type { LinkProps } from "@/framework";

import { Link } from "@/framework";
import { cn } from "@/utils/cn";

import { useOwnFolder, SidebarTreeContext, useSidebar } from "./context";
import { TreeChevron, FolderChevron } from "./folder-trigger";
import { useCursor, useAutoScroll, partClass, cursorClass } from "./tree";

type FolderLinkProps = LinkProps & { active?: boolean };

/** The name of a folder with an index page. Its chevron only opens and closes it. */
function SidebarFolderLink(props: FolderLinkProps): JSX.Element {
  const folder = useOwnFolder();
  const isTree = useContext(SidebarTreeContext) !== false;
  return (
    <Show
      when={isTree && folder.value !== undefined}
      fallback={<PlainFolderLink {...props} />}
    >
      <TreeFolderLink {...props} />
    </Show>
  );
}

/** Whether a click landed on the chevron rather than on the name of the folder. */
function isOnChevron(e: MouseEvent): boolean {
  return (
    e.target instanceof Element && e.target.closest("[data-icon]") !== null
  );
}

function TreeFolderLink(props: FolderLinkProps): JSX.Element {
  let element!: HTMLAnchorElement;
  const folder = useOwnFolder();
  const sidebar = useSidebar();
  const cursor = useCursor(() => folder.value);
  useAutoScroll(
    () => props.active === true || cursor() !== undefined,
    () => element,
  );
  const rest = omit(props, "active", "children", "ref");
  return (
    <TreeItemLabel
      render={(label) => (
        <Link
          {...label}
          {...rest}
          data-active={String(Boolean(props.active))}
          data-cursor={cursor()}
          prefetch={sidebar.prefetch}
          class={cn(partClass(label), props.class, cursorClass)}
          ref={[
            (node: HTMLAnchorElement) => {
              element = node;
            },
            props.ref,
            label.ref,
          ]}
          onClick={(e) => {
            if (!folder.collapsible) {
              return;
            }
            if (isOnChevron(e)) {
              // The tree's indicator toggles the folder itself.
              e.preventDefault();
            } else {
              folder.setOpen(props.active === true ? !folder.open : true);
            }
          }}
        />
      )}
    >
      {props.children}
      <TreeChevron />
    </TreeItemLabel>
  );
}

function PlainFolderLink(props: FolderLinkProps): JSX.Element {
  let element!: HTMLAnchorElement;
  const folder = useOwnFolder();
  const sidebar = useSidebar();
  useAutoScroll(
    () => props.active === true,
    () => element,
  );
  const rest = omit(props, "active", "children", "ref");
  return (
    <Link
      data-active={String(Boolean(props.active))}
      aria-current={props.active === true ? "page" : undefined}
      onClick={(e) => {
        if (!folder.collapsible) {
          return;
        }
        if (isOnChevron(e)) {
          folder.setOpen((prev) => !prev);
          e.preventDefault();
        } else {
          folder.setOpen(props.active === true ? !folder.open : true);
        }
      }}
      prefetch={sidebar.prefetch}
      {...rest}
      ref={[
        (node: HTMLAnchorElement) => {
          element = node;
        },
        props.ref,
      ]}
    >
      {props.children}
      <Show when={folder.collapsible}>
        <FolderChevron />
      </Show>
    </Link>
  );
}

export { SidebarFolderLink };
