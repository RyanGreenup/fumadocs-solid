"use client";

import {
  Accordion as Root,
  AccordionHeader as Header,
  AccordionItem as Item,
  AccordionPanel,
  AccordionTrigger as Trigger,
} from "@ui-sdk/react/accordion";
import { ChevronRight } from "lucide-react";
import { type ComponentProps, type ReactNode } from "react";

import { cn } from "../../lib/cn";

export function Accordion({
  className,
  ...props
}: ComponentProps<typeof Root>) {
  return (
    <Root
      collapsible
      className={(s) =>
        cn(
          "divide-y divide-fd-border overflow-hidden rounded-lg border bg-fd-card",
          typeof className === "function" ? className(s) : className,
        )
      }
      {...props}
    />
  );
}

export function AccordionItem({
  children,
  ...props
}: ComponentProps<typeof Item>) {
  return <Item {...props}>{children}</Item>;
}

export function AccordionHeader({
  className,
  children,
  ...props
}: ComponentProps<typeof Header>) {
  return (
    <Header
      className={(s) =>
        cn(
          "scroll-m-24 not-prose flex flex-row items-center text-fd-card-foreground font-medium has-focus-visible:bg-fd-accent",
          typeof className === "function" ? className(s) : className,
        )
      }
      {...props}
    >
      {children}
    </Header>
  );
}

export function AccordionTrigger({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Trigger>, "children"> & {
  children?: ReactNode;
}) {
  return (
    <Trigger
      className={(s) =>
        cn(
          "group flex flex-1 items-center gap-2 px-3 py-2.5 text-start focus-visible:outline-hidden",
          typeof className === "function" ? className(s) : className,
        )
      }
      {...props}
    >
      <ChevronRight className="size-4 shrink-0 text-fd-muted-foreground transition-transform duration-200 group-data-open:rotate-90" />
      {children}
    </Trigger>
  );
}

export function AccordionContent({
  className,
  children,
  ...props
}: ComponentProps<typeof AccordionPanel>) {
  return (
    <AccordionPanel
      className={(s) =>
        cn(
          "h-(--accordion-panel-height) overflow-hidden transition-[height] ease-out data-ending-style:h-0 data-starting-style:h-0",
          typeof className === "function" ? className(s) : className,
        )
      }
      {...props}
    >
      {children}
    </AccordionPanel>
  );
}
