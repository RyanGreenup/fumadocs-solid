import type { ComponentProps, JSX } from "@solidjs/web";
import type { Accessor, Setter } from "solid-js";

import { Progress } from "@ui-sdk/solid/progress";
import { createSignal, createEffect, createMemo } from "solid-js";

import { useTOCSelector } from "@/components/toc";
import { useTreePath } from "@/contexts/tree";
import { cn } from "@/utils/cn";
import { onOutsideClick } from "@/utils/outside-click";
import { solidNode } from "@/utils/solid-node";
import { t } from "@/utils/t";

import type { TOCContent } from "./toc-list";

type TOCPopoverOptions = TOCContent & {
  trigger?: ComponentProps<"button">;
  content?: ComponentProps<"div">;
};

interface TOCPopoverState {
  open: Accessor<boolean>;
  setOpen: Setter<boolean>;
  ref: (el: HTMLElement) => void;
}

/**
 * Holds whether a table of contents popover is open, and closes it on a click
 * outside.
 */
function createTOCPopover(): TOCPopoverState {
  let header!: HTMLElement;
  const [open, setOpen] = createSignal(false);
  createEffect(open, (visible) =>
    visible
      ? onOutsideClick(
          () => header,
          () => {
            setOpen(false);
          },
        )
      : undefined,
  );
  return {
    open,
    setOpen,
    ref: (el: HTMLElement): void => {
      header = el;
    },
  };
}

/** A ring that fills with the reader's progress through the headings. */
function TOCProgress(props: { size?: number; class?: string }): JSX.Element {
  const size = (): number => props.size ?? 16;
  const center = (): number => size() / 2;
  const radius = (): number => center() - 1.5;
  const circumference = (): number => 2 * Math.PI * radius();
  const value = createMemo(() =>
    useTOCSelector(
      (items) =>
        (items.findLastIndex((item) => item.active) + 1) /
        Math.max(1, items.length),
    ),
  );
  return (
    <Progress
      value={value()}
      max={1}
      aria-label={t("On this page")}
      class={props.class}
      render={(attrs) => <span {...attrs} />}
    >
      <svg
        width={size()}
        height={size()}
        viewBox={`0 0 ${size()} ${size()}`}
        fill="none"
        stroke-width={1.5}
      >
        <circle
          cx={center()}
          cy={center()}
          r={radius()}
          class="stroke-current/25"
        />
        <circle
          cx={center()}
          cy={center()}
          r={radius()}
          stroke="currentColor"
          stroke-linecap="round"
          stroke-dasharray={String(circumference())}
          stroke-dashoffset={circumference() * (1 - value())}
          transform={`rotate(-90 ${center()} ${center()})`}
          class="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
    </Progress>
  );
}

/** The name of the current page, or else the title of its table of contents. */
function usePageLabel(): JSX.Element {
  return solidNode(useTreePath().at(-1)?.name) ?? t("On this page");
}

/** The label of a popover's trigger: the page, or the active heading while it is closed. */
function TOCPopoverLabel(props: { open: boolean }): JSX.Element {
  const heading = createMemo(() =>
    useTOCSelector((items) => items.find((item) => item.active)?.original),
  );
  const showHeading = (): boolean => Boolean(heading()) && !props.open;
  return (
    <span class="grid flex-1 *:my-auto *:row-start-1 *:col-start-1">
      <span
        class={cn(
          "truncate transition-[opacity,translate,color]",
          props.open && "text-fd-foreground",
          showHeading() && "opacity-0 -translate-y-full pointer-events-none",
        )}
      >
        {usePageLabel()}
      </span>
      <span
        class={cn(
          "truncate transition-[opacity,translate]",
          !showHeading() && "opacity-0 translate-y-full pointer-events-none",
        )}
      >
        {solidNode(heading()?.title)}
      </span>
    </span>
  );
}

export type { TOCPopoverOptions };
export { createTOCPopover, TOCPopoverLabel, TOCProgress, usePageLabel };
export type { TOCContent } from "./toc-list";
export { TOCList } from "./toc-list";
