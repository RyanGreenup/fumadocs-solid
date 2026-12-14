import type { ComponentProps, JSX } from "@solidjs/web";

import {
  SegmentedControl as Root,
  SegmentedControlIndicator,
  SegmentedControlItem as Item,
} from "@ui-sdk/solid/segmented-control";
import { cn } from "cn";
import { omit } from "solid-js";

/** A segmented control with the look of the fumadocs-ui tab lists. */
function SegmentedControl(props: ComponentProps<typeof Root>): JSX.Element {
  const rest = omit(props, "children", "class");
  return (
    <Root
      {...rest}
      class={cn(
        "relative isolate inline-flex w-fit items-center rounded-lg border border-fd-border bg-fd-secondary p-0.5 text-fd-muted-foreground",
        typeof props.class === "string" ? props.class : undefined,
      )}
    >
      <SegmentedControlIndicator class="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-md bg-fd-background shadow-sm transition-[top,left,width,height] duration-200 not-data-visible:hidden data-[activation-direction=none]:transition-none" />
      {props.children}
    </Root>
  );
}

/** An item of a segmented control. */
function SegmentedControlItem(props: ComponentProps<typeof Item>): JSX.Element {
  return (
    <Item
      {...props}
      class={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors outline-none hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring data-checked:text-fd-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-3.5",
        typeof props.class === "string" ? props.class : undefined,
      )}
    />
  );
}

export { SegmentedControl, SegmentedControlItem };
