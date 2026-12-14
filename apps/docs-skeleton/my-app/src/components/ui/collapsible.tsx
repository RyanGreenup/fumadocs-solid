"use client";
import type { ComponentProps } from "react";

import {
  Collapsible as Root,
  CollapsiblePanel,
  CollapsibleTrigger as Trigger,
} from "@ui-sdk/react/collapsible";

import { cn } from "../../lib/cn";

export const Collapsible: typeof Root = Root;

export const CollapsibleTrigger: typeof Trigger = Trigger;

export function CollapsibleContent({
  children,
  className,
  ...props
}: ComponentProps<typeof CollapsiblePanel>) {
  return (
    <CollapsiblePanel
      {...props}
      className={(s) =>
        cn(
          "overflow-hidden [&[hidden]:not([hidden='until-found'])]:hidden h-(--collapsible-panel-height) transition-[height,opacity] data-starting-style:opacity-0 data-starting-style:h-0 data-ending-style:h-0 data-ending-style:opacity-0",
          typeof className === "function" ? className(s) : className,
        )
      }
    >
      {children}
    </CollapsiblePanel>
  );
}

export type CollapsibleProps = ComponentProps<typeof Root>;
export type CollapsibleContentProps = ComponentProps<typeof CollapsiblePanel>;
export type CollapsibleTriggerProps = ComponentProps<typeof Trigger>;
