import type { ComponentProps, JSX } from "@solidjs/web";

import { Progress } from "@ui-sdk/solid/progress";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";

import * as Base from "@/components/toc";
import * as TocBlock from "@/components/toc/block";
import * as TocClerk from "@/components/toc/clerk";
import * as TocDefault from "@/components/toc/default";
import { t } from "@/utils/t";

const variants = { normal: TocDefault, clerk: TocClerk, block: TocBlock };

export type TOCContent = {
  container?: ComponentProps<"div">;
  header?: JSX.Element;
  footer?: JSX.Element;
} & (
  | { style?: "normal"; list?: TocDefault.TOCItemsProps }
  | { style: "clerk"; list?: TocClerk.TOCItemsProps }
  | { style: "block"; list?: TocBlock.TOCItemsProps }
);

export type TOCPopoverOptions = TOCContent & {
  trigger?: ComponentProps<"button">;
  content?: ComponentProps<"div">;
};

export function TOCList(props: {
  style?: keyof typeof variants;
  list?: TocDefault.TOCItemsProps;
  class?: string;
  onSelect?: () => void;
}) {
  return (
    <Base.TOCScrollArea class={props.class}>
      <Show when={variants[props.style ?? "normal"]} keyed>
        {(variant) => (
          <variant.TOCItems {...props.list}>
            <For each={Base.useTOCItems()} fallback={<variant.TOCEmpty />}>
              {(item) => (
                <variant.TOCItem item={item} onClick={props.onSelect} />
              )}
            </For>
          </variant.TOCItems>
        )}
      </Show>
    </Base.TOCScrollArea>
  );
}

export function createTOCPopover() {
  let header: HTMLElement;
  const [open, setOpen] = createSignal(false);
  createEffect(open, (visible) => {
    if (!visible) return;
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !header.contains(event.target))
        setOpen(false);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  });
  return {
    open,
    setOpen,
    ref: (el: HTMLElement) => {
      header = el;
    },
  };
}

export function TOCProgress(props: { size?: number; class?: string }) {
  const size = () => props.size ?? 16;
  const center = () => size() / 2;
  const radius = () => center() - 1.5;
  const circumference = () => 2 * Math.PI * radius();
  const value = createMemo(() =>
    Base.useTOCSelector(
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
