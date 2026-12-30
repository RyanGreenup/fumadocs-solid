import type { JSX } from "@solidjs/web";

import {
  ResizableHandle,
  ResizablePanel as SdkResizablePanel,
  Resizable as SdkResizable,
} from "@ui-sdk/solid/resizable";
import {
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
  ScrollArea as SdkScrollArea,
} from "@ui-sdk/solid/scroll-area";

import { cn } from "../../lib/cn";
import { focusRing } from "./styles";

const size = (value: number | string | undefined, fallback: string): string =>
  typeof value === "number" ? `${value}px` : (value ?? fallback);

export interface ScrollAreaProps {
  /** Names the area for screen readers, like "Release notes". */
  label: string;
  /** The most it grows before it scrolls, in pixels or as a CSS length. Defaults to 16rem. */
  height?: number | string;
  class?: string;
  children?: JSX.Element;
}

/** A box of fixed height whose content scrolls, with a slim scrollbar. */
export function ScrollArea(props: ScrollAreaProps): JSX.Element {
  return (
    <SdkScrollArea
      type="auto"
      class={cn(
        "relative my-6 flex overflow-hidden rounded-xl border bg-fd-card",
        props.class,
      )}
      style={{ "max-height": size(props.height, "16rem") }}
    >
      <ScrollAreaViewport
        render={(part) => <section {...part} />}
        aria-label={props.label}
        tabindex={0}
        class={cn("max-h-[inherit] w-full rounded-xl", focusRing)}
      >
        <ScrollAreaContent class="px-4 py-1 text-sm *:first:mt-3 *:last:mb-3">
          {props.children}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar
        orientation="vertical"
        class="m-1 flex w-1.5 touch-none rounded-full opacity-0 transition-opacity select-none data-visible:opacity-100"
      >
        <ScrollAreaThumb class="w-full rounded-full bg-fd-muted-foreground/50 hover:bg-fd-muted-foreground" />
      </ScrollAreaScrollbar>
    </SdkScrollArea>
  );
}

export interface ResizableProps {
  orientation?: "horizontal" | "vertical";
  /** The group's height, in pixels or as a CSS length. Defaults to 16rem. */
  height?: number | string;
  class?: string;
  children?: JSX.Element;
}

/** Panels side by side, or stacked, with `<Resizer>`s between them to drag. */
export function Resizable(props: ResizableProps): JSX.Element {
  return (
    <SdkResizable
      orientation={props.orientation ?? "horizontal"}
      class={cn(
        "not-prose my-6 overflow-hidden rounded-xl border bg-fd-card",
        props.class,
      )}
      style={{ height: size(props.height, "16rem") }}
    >
      {props.children}
    </SdkResizable>
  );
}

export interface ResizablePanelProps {
  /** Its starting share of the group, as a percentage. Panels without one share what's left. */
  defaultSize?: number;
  /** The smallest share it can shrink to, as a percentage. */
  minSize?: number;
  class?: string;
  children?: JSX.Element;
}

/** One panel of a `Resizable`. */
export function ResizablePanel(props: ResizablePanelProps): JSX.Element {
  return (
    <SdkResizablePanel
      defaultSize={props.defaultSize}
      minSize={props.minSize ?? 10}
      class={cn("overflow-auto p-4 text-sm", props.class)}
    >
      {props.children}
    </SdkResizablePanel>
  );
}

export interface ResizerProps {
  /** Names the handle for screen readers, like "Resize sidebar". */
  label?: string;
}

/** The handle between two panels. Drag it, or focus it and use the arrow keys. */
export function Resizer(props: ResizerProps): JSX.Element {
  return (
    <ResizableHandle
      aria-label={props.label ?? "Resize panels"}
      class={cn(
        "relative shrink-0 bg-fd-border transition-colors data-hovering:bg-fd-primary data-dragging:bg-fd-primary data-[orientation=horizontal]:w-px data-[orientation=vertical]:h-px",
        focusRing,
      )}
    />
  );
}
