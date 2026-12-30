import type { JSX } from "@solidjs/web";
import type { TimelineStatus } from "@ui-sdk/solid/timeline";

import { ChevronDown } from "@lucide/solid";
import {
  Timeline as TimelineRoot,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@ui-sdk/solid/timeline";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "fumadocs-ui/components/ui/collapsible";
import { createMemo, For, Show } from "solid-js";

import { cn } from "../lib/cn";

/** Splits text on backticks so `foo` renders as inline code, the way it would in Markdown. */
export function inlineCode(text: string): JSX.Element {
  // Splitting on a group keeps what it matched, so every second part is code.
  const parts = text.split(/`(?<code>[^`]+)`/u);
  return (
    <For each={parts}>
      {(part, index) => (
        <Show when={index() % 2 === 1} fallback={part}>
          <code>{part}</code>
        </Show>
      )}
    </For>
  );
}

export interface TimelineProps {
  /** Names the list for screen readers. */
  "aria-label"?: string;
  /** Show the step number in each marker. Defaults to true; false draws a plain dot. */
  numbered?: boolean;
  /** The number of the first step. */
  start?: number;
  class?: string;
  children?: JSX.Element;
}

/** A numbered list of steps joined by a line, for procedures in the docs. */
export function Timeline(props: TimelineProps): JSX.Element {
  return (
    <TimelineRoot
      aria-label={props["aria-label"] ?? "Steps"}
      data-numbered={props.numbered === false ? undefined : ""}
      style={{ "counter-reset": `timeline-step ${(props.start ?? 1) - 1}` }}
      class={cn("my-6 flex flex-col", props.class)}
    >
      {props.children}
    </TimelineRoot>
  );
}

export interface TimelineStepProps {
  /** The step's heading. Text between backticks renders as inline code. */
  title: string | JSX.Element;
  /** Optional text shown beside the title, like "2 min" or a date. */
  time?: string;
  /** A machine-readable value for `time`, like "PT2M" or "2026-11-10". */
  datetime?: string;
  /** Marks a step as done, in progress or still to come. */
  status?: TimelineStatus;
  children?: JSX.Element;
}

/** One step in a `Timeline`. The body is MDX, so Markdown, inline code and code blocks work. */
export function TimelineStep(props: TimelineStepProps): JSX.Element {
  const title = createMemo(() => {
    const value = props.title;
    return typeof value === "string" ? inlineCode(value) : value;
  });
  return (
    <TimelineItem
      status={props.status}
      class="group relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 rounded-lg pb-8 outline-none last:pb-0 focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:ring-offset-4 focus-visible:ring-offset-fd-background"
    >
      <TimelineMarker
        class={cn(
          "relative z-1 col-start-1 row-start-1 flex size-8 items-center justify-center rounded-full border bg-fd-secondary text-sm font-medium text-fd-secondary-foreground tabular-nums",
          "[counter-increment:timeline-step] in-data-numbered:before:content-[counter(timeline-step)]",
          "not-in-data-numbered:mt-2.5 not-in-data-numbered:ms-2.5 not-in-data-numbered:size-3 not-in-data-numbered:bg-fd-muted-foreground",
          "data-complete:border-fd-primary data-complete:bg-fd-primary data-complete:text-fd-primary-foreground",
          "data-current:border-fd-primary data-current:text-fd-primary data-current:ring-4 data-current:ring-fd-primary/15",
          "data-upcoming:text-fd-muted-foreground",
        )}
      />
      <TimelineConnector class="absolute top-9 bottom-1 start-4 w-px -translate-x-1/2 bg-fd-muted-foreground/30 group-last:hidden rtl:translate-x-1/2 data-complete:bg-fd-primary/60" />
      <div class="col-start-2 flex min-h-8 flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
        <TimelineTitle class="font-semibold text-fd-foreground data-upcoming:text-fd-muted-foreground">
          {title()}
        </TimelineTitle>
        <Show when={props.time}>
          <TimelineTime
            datetime={props.datetime}
            class="text-xs text-fd-muted-foreground"
          >
            {props.time}
          </TimelineTime>
        </Show>
      </div>
      <TimelineDescription class="col-start-2 mt-1 [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        {props.children}
      </TimelineDescription>
    </TimelineItem>
  );
}

export interface TimelineDetailsProps {
  /** The button text. Text between backticks renders as inline code. */
  summary?: string;
  /** Start open. */
  defaultOpen?: boolean;
  children?: JSX.Element;
}

/** Technical details inside a step, hidden until the reader opens them. */
export function TimelineDetails(props: TimelineDetailsProps): JSX.Element {
  return (
    <Collapsible
      defaultOpen={props.defaultOpen}
      class="my-3 rounded-lg border bg-fd-card text-sm text-fd-card-foreground"
    >
      <CollapsibleTrigger class="group/trigger flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start font-medium text-fd-muted-foreground transition-colors outline-none hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring data-open:text-fd-foreground">
        <ChevronDown class="size-4 shrink-0 -rotate-90 transition-transform group-data-open/trigger:rotate-0 rtl:rotate-90" />
        <span>{inlineCode(props.summary ?? "Technical details")}</span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div class="prose-no-margin border-t px-4 py-3">{props.children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export const timelineComponents = { Timeline, TimelineStep, TimelineDetails };
