import type { JSX } from "@solidjs/web";

import { ExternalLink } from "@lucide/solid";
import { TreeItem, TreeItemLabel } from "@ui-sdk/solid/tree";
import { Show, omit } from "solid-js";

import type { LinkProps } from "@/framework";

import { Link } from "@/framework";
import { cn } from "@/utils/cn";

import { useSidebar } from "./context";
import {
  useTreeValue,
  useCursor,
  useAutoScroll,
  treeRowClass,
  partClass,
  cursorClass,
} from "./tree";

type SidebarItemProps = LinkProps & {
  active?: boolean;
  icon?: JSX.Element;
  /** The item's value in the sidebar tree. */
  value?: string;
  /** Plain-text name, for typeahead in the sidebar tree. */
  label?: string;
};

/** A link of the sidebar, which joins the page tree when it has a `value`. */
function SidebarItem(props: SidebarItemProps): JSX.Element {
  const value = useTreeValue(() => props.value);
  return (
    <Show when={value} keyed fallback={<PlainItem {...props} />}>
      {(id) => <TreeLinkItem {...props} value={id} />}
    </Show>
  );
}

function TreeLinkItem(
  props: SidebarItemProps & { value: string },
): JSX.Element {
  let element!: HTMLAnchorElement;
  const sidebar = useSidebar();
  const cursor = useCursor(() => props.value);
  useAutoScroll(
    () => props.active === true || cursor() !== undefined,
    () => element,
  );
  const rest = omit(
    props,
    "active",
    "icon",
    "children",
    "ref",
    "value",
    "label",
  );
  return (
    <TreeItem value={props.value} label={props.label} class={treeRowClass}>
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
          />
        )}
      >
        {props.icon ?? (props.external === true && <ExternalLink />)}
        {props.children}
      </TreeItemLabel>
    </TreeItem>
  );
}

function PlainItem(props: SidebarItemProps): JSX.Element {
  let element!: HTMLAnchorElement;
  const sidebar = useSidebar();
  useAutoScroll(
    () => props.active === true,
    () => element,
  );
  const rest = omit(
    props,
    "active",
    "icon",
    "children",
    "ref",
    "value",
    "label",
  );
  return (
    <Link
      data-active={String(Boolean(props.active))}
      aria-current={props.active === true ? "page" : undefined}
      prefetch={sidebar.prefetch}
      {...rest}
      ref={[
        (node: HTMLAnchorElement) => {
          element = node;
        },
        props.ref,
      ]}
    >
      {props.icon ?? (props.external === true && <ExternalLink />)}
      {props.children}
    </Link>
  );
}

export { SidebarItem };
