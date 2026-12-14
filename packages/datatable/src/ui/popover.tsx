import type { ComponentProps, JSX } from "@solidjs/web";

import { PopoverContent as Content } from "@ui-sdk/solid/popover";
import { cn } from "cn";

/** The gap in px between the trigger and the panel. */
const SIDE_OFFSET = 4;

/** Popover panel with the look of the fumadocs-ui popovers. */
function PopoverContent(props: ComponentProps<typeof Content>): JSX.Element {
  return (
    <Content
      {...props}
      align={props.align ?? "end"}
      side={props.side ?? "bottom"}
      sideOffset={props.sideOffset ?? SIDE_OFFSET}
      class={(state) =>
        cn(
          "z-50 max-h-(--available-height) max-w-[calc(100vw-2rem)] origin-(--transform-origin) overflow-y-auto rounded-xl border border-fd-border bg-fd-popover/80 p-2 text-sm text-fd-popover-foreground shadow-lg backdrop-blur-lg focus-visible:outline-hidden data-closed:animate-fd-popover-out data-open:animate-fd-popover-in",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

export { PopoverContent };
export { Popover, PopoverTrigger } from "@ui-sdk/solid/popover";
