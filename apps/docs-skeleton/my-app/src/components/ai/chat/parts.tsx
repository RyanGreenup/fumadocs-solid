import type { JSX } from "@solidjs/web";
import type { UIMessage } from "ai";

import { CopyIcon, CheckIcon } from "@lucide/solid";
import { Tooltip, TooltipTrigger, TooltipContent } from "@ui-sdk/solid/tooltip";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { useCopyButton } from "fumadocs-ui/utils/use-copy-button";
import { For } from "solid-js";

import { cn } from "../../../lib/cn";
import { t } from "../../../lib/t";

/** An icon button with a tooltip. */
function Action(props: {
  label: string;
  class?: string;
  onClick: () => void;
  children: JSX.Element;
}): JSX.Element {
  return (
    <Tooltip type="label">
      <TooltipTrigger
        class={cn(
          buttonVariants({ variant: "ghost" }),
          "size-7 p-0 text-fd-muted-foreground [&_svg]:size-4",
          props.class,
        )}
        onClick={() => {
          props.onClick();
        }}
      >
        {props.children}
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        sideOffset={6}
        class="z-50 rounded-md border bg-fd-popover px-2 py-1 text-xs text-fd-popover-foreground shadow-(--shadow-popup) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none"
      >
        {props.label}
      </TooltipContent>
    </Tooltip>
  );
}

const small = "size-6 [&_svg]:size-3.5";

/** A button that copies text. */
function CopyAction(props: { text: string }): JSX.Element {
  const [checked, copy] = useCopyButton(() =>
    navigator.clipboard.writeText(props.text),
  );
  return (
    <Action
      label={checked() ? t("Copied") : t("Copy")}
      class={small}
      onClick={() => {
        copy().catch(reportError);
      }}
    >
      <IconSwap swapped={checked()} from={<CopyIcon />} to={<CheckIcon />} />
    </Action>
  );
}

/** Cross-fades between two icons. */
function IconSwap(props: {
  swapped: boolean;
  from: JSX.Element;
  to: JSX.Element;
}): JSX.Element {
  const layer =
    "col-start-1 row-start-1 flex transition-[opacity,scale,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
  const hidden = "scale-50 opacity-0 blur-[2px]";

  return (
    <span class="inline-grid place-items-center">
      <span
        aria-hidden={props.swapped ? "true" : "false"}
        class={cn(layer, props.swapped && hidden)}
      >
        {props.from}
      </span>
      <span
        aria-hidden={props.swapped ? "false" : "true"}
        class={cn(layer, !props.swapped && hidden)}
      >
        {props.to}
      </span>
    </span>
  );
}

const orbit = [1.6, 1.35, 1.15, 1, 0.85, 0.72, 0.6].map((r, i) => {
  const angle = (-i * 32 * Math.PI) / 180;
  return {
    cx: 8 + 5.5 * Math.sin(angle),
    cy: 8 - 5.5 * Math.cos(angle),
    r,
    opacity: 1 - i * 0.12,
  };
});

/** A turning ring of dots. */
function Spinner(): JSX.Element {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      class="size-4 shrink-0 text-fd-primary motion-safe:animate-spin motion-safe:[animation-duration:1.2s]"
    >
      <For each={orbit}>{(dot) => <circle {...dot} fill="currentColor" />}</For>
    </svg>
  );
}

/** Delays an entry animation by the element's place among its siblings. */
function stagger(base = 0): JSX.CSSProperties {
  return {
    "animation-delay": `calc(${base}ms + (sibling-index() - 1) * 50ms)`,
    "animation-fill-mode": "backwards",
  };
}

/** The text of a message, without its other parts. */
function textOf(message: UIMessage): string {
  let text = "";
  for (const part of message.parts) {
    if (part.type === "text") {
      text += part.text;
    }
  }
  return text;
}

export { textOf, Action, stagger, IconSwap, Spinner, CopyAction, small };
