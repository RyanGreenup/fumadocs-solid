import type { ComponentProps, JSX } from "@solidjs/web";

import {
  MenuContent as Content,
  MenuGroupLabel as GroupLabel,
  MenuItem as Item,
  MenuSeparator as Separator,
} from "@ui-sdk/solid/menu";
import { cn } from "cn";

/** The menu panel, with the look of the fumadocs-ui popovers. */
function MenuContent(props: ComponentProps<typeof Content>): JSX.Element {
  return (
    <Content
      sideOffset={4}
      {...props}
      class={cn(
        "z-50 max-h-(--available-height) min-w-48 origin-(--transform-origin) overflow-y-auto rounded-xl border border-fd-border bg-fd-popover/80 p-1 text-sm text-fd-popover-foreground shadow-lg backdrop-blur-lg outline-none data-closed:animate-fd-popover-out data-open:animate-fd-popover-in",
        typeof props.class === "string" ? props.class : undefined,
      )}
    />
  );
}

/** A menu entry. */
function MenuItem(props: ComponentProps<typeof Item>): JSX.Element {
  return (
    <Item
      {...props}
      class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none select-none data-disabled:opacity-50 data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground"
    />
  );
}

/** The heading of a group of entries. */
function MenuGroupLabel(props: ComponentProps<typeof GroupLabel>): JSX.Element {
  return (
    <GroupLabel
      {...props}
      class="px-2 py-1 text-xs font-medium text-fd-muted-foreground"
    />
  );
}

/** A line between groups of entries. */
function MenuSeparator(): JSX.Element {
  return <Separator class="-mx-1 my-1 h-px bg-fd-border" />;
}

export { MenuContent, MenuGroupLabel, MenuItem, MenuSeparator };
export { Menu, MenuGroup } from "@ui-sdk/solid/menu";
