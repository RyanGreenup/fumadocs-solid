"use client";
import type { ComponentProps } from "react";

import {
  Popover as Root,
  PopoverClose as Close,
  PopoverContent as Content,
  PopoverTrigger as Trigger,
} from "@ui-sdk/react/popover";

import { cn } from "@/utils/cn";

export const Popover: typeof Root = Root;

export const PopoverTrigger: typeof Trigger = Trigger;

export function PopoverContent({
  className,
  align = "center",
  sideOffset = 4,
  ...props
}: ComponentProps<typeof Content>) {
  return (
    <Content
      align={align}
      side="bottom"
      sideOffset={sideOffset}
      className={(s) =>
        cn(
          "z-50 origin-(--transform-origin) overflow-y-auto max-h-(--available-height) min-w-[240px] w-(--anchor-width) max-w-[98vw] rounded-xl border bg-fd-popover/60 backdrop-blur-lg p-2 text-sm text-fd-popover-foreground shadow-lg focus-visible:outline-hidden data-closed:animate-fd-popover-out data-open:animate-fd-popover-in",
          typeof className === "function" ? className(s) : className,
        )
      }
      {...props}
    />
  );
}

export const PopoverClose: typeof Close = Close;
