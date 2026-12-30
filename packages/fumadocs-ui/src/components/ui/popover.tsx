import type { ComponentProps, JSX } from "@solidjs/web";

import { PopoverContent as Content } from "@ui-sdk/solid/popover";

import { cn } from "@/utils/cn";

export { Popover, PopoverClose, PopoverTrigger } from "@ui-sdk/solid/popover";

/** The styled content of a popover, centered below its trigger by default. */
export function PopoverContent(
  props: ComponentProps<typeof Content>,
): JSX.Element {
  return (
    <Content
      {...props}
      align={props.align ?? "center"}
      side={props.side ?? "bottom"}
      sideOffset={props.sideOffset ?? 4}
      class={(state) =>
        cn(
          "z-50 origin-(--transform-origin) overflow-y-auto max-h-(--available-height) min-w-[240px] w-(--anchor-width) max-w-[98vw] rounded-xl border bg-fd-popover/60 backdrop-blur-lg p-2 text-sm text-fd-popover-foreground shadow-lg focus-visible:outline-hidden data-closed:animate-fd-popover-out data-open:animate-fd-popover-in",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}
