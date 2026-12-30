import type { JSX, ComponentProps } from "@solidjs/web";

import { Show } from "solid-js";

import {
  useFolderDepth,
  SidebarSeparator as BaseSidebarSeparator,
  SidebarItem as BaseSidebarItem,
  SidebarFolderTrigger as BaseSidebarFolderTrigger,
  SidebarFolderLink as BaseSidebarFolderLink,
  SidebarFolderContent as BaseSidebarFolderContent,
  SidebarFolder as BaseSidebarFolder,
} from "@/components/sidebar/base";
import { createLinkItemRenderer } from "@/components/sidebar/link-item";
import { createPageTreeRenderer } from "@/components/sidebar/page-tree";
import { cn } from "@/utils/cn";
import { cva } from "@/utils/cva";

/** The styles of an item in the sidebar. */
const itemVariants = cva(
  "relative flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start wrap-anywhere outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-fd-ring [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      active: {
        true: "bg-fd-primary/10 text-fd-primary",
        false: "text-fd-muted-foreground hover:text-fd-accent-foreground",
      },
    },
    defaultVariants: { active: false },
  },
);

function ActiveLine(): JSX.Element {
  return <span class="absolute -start-1 inset-y-2 w-px bg-fd-primary" />;
}

function SidebarSeparator(props: ComponentProps<"p">): JSX.Element {
  const depth = useFolderDepth();
  return (
    <BaseSidebarSeparator
      {...props}
      class={cn(
        "mb-1.5 px-2.5 text-xs font-medium text-fd-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0",
        depth > 0 && "mt-4 first:mt-1",
        props.class,
      )}
    />
  );
}

function SidebarItem(
  props: ComponentProps<typeof BaseSidebarItem>,
): JSX.Element {
  const depth = useFolderDepth();
  return (
    <BaseSidebarItem
      {...props}
      class={cn(itemVariants({ active: props.active }), props.class)}
    >
      <Show when={props.active === true && depth > 0}>
        <ActiveLine />
      </Show>
      {props.children}
    </BaseSidebarItem>
  );
}

function SidebarFolderTrigger(
  props: ComponentProps<typeof BaseSidebarFolderTrigger>,
): JSX.Element {
  return (
    <BaseSidebarFolderTrigger
      {...props}
      class={cn(itemVariants(), "[&>[data-icon]]:size-3.5")}
    />
  );
}

function SidebarFolderLink(
  props: ComponentProps<typeof BaseSidebarFolderLink>,
): JSX.Element {
  const depth = useFolderDepth();
  return (
    <BaseSidebarFolderLink
      {...props}
      class={cn(
        itemVariants({ active: props.active }),
        "[&>[data-icon]]:size-3.5",
        props.class,
      )}
    >
      <Show when={props.active === true && depth > 1}>
        <ActiveLine />
      </Show>
      {props.children}
    </BaseSidebarFolderLink>
  );
}

function SidebarFolderContent(
  props: ComponentProps<typeof BaseSidebarFolderContent>,
): JSX.Element {
  return (
    <BaseSidebarFolderContent
      {...props}
      class="relative flex flex-col ms-3 ps-1"
    >
      <span class="absolute start-0 inset-y-1 w-px bg-fd-border" />
      {props.children}
    </BaseSidebarFolderContent>
  );
}

/** The page tree in the sidebar. */
const SidebarPageTree = createPageTreeRenderer({
  SidebarFolder: BaseSidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  SidebarSeparator,
});

/** A link of the layout in the sidebar. */
const SidebarLinkItem = createLinkItemRenderer({
  SidebarFolder: BaseSidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
});

export { SidebarLinkItem, SidebarPageTree, itemVariants };
