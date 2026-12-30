import type { ComponentProps, JSX } from "@solidjs/web";

import {
  CircleCheck,
  CircleX,
  Info,
  Lightbulb,
  TriangleAlert,
} from "@lucide/solid";
import { createMemo, dynamicComponent, omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

type CalloutType =
  | "info"
  | "warn"
  | "error"
  | "success"
  | "warning"
  | "tip"
  | "idea";

const icons = {
  info: Info,
  warning: TriangleAlert,
  error: CircleX,
  success: CircleCheck,
  idea: Lightbulb,
};

/** A highlighted note with an icon and an optional title. */
function Callout(
  props: { title?: JSX.Element } & Omit<CalloutContainerProps, "title">,
): JSX.Element {
  const rest = omit(props, "title", "children");
  return (
    <CalloutContainer {...rest}>
      <Show when={props.title}>
        {(title) => <CalloutTitle>{title()}</CalloutTitle>}
      </Show>
      <CalloutDescription>{props.children}</CalloutDescription>
    </CalloutContainer>
  );
}

interface CalloutContainerProps extends ComponentProps<"div"> {
  type?: CalloutType;
  icon?: JSX.Element;
}

/** The colored box and icon of a callout. */
function CalloutContainer(props: CalloutContainerProps): JSX.Element {
  const type = createMemo(() => {
    if (props.type === "warn") {
      return "warning";
    }
    if (props.type === "tip") {
      return "info";
    }
    return props.type ?? "info";
  });
  const Icon = dynamicComponent(() => icons[type()]);
  const style = (): string | JSX.CSSProperties => {
    const color = `var(--color-fd-${type()}, var(--color-fd-muted))`;
    return typeof props.style === "string"
      ? `--callout-color:${color};${props.style}`
      : { "--callout-color": color, ...props.style };
  };

  const rest = omit(props, "type", "icon", "class", "style", "children");
  return (
    <div
      {...rest}
      class={cn(
        "flex gap-2 my-4 rounded-xl border bg-fd-card p-3 ps-1 text-sm text-fd-card-foreground",
        props.class,
      )}
      style={style()}
    >
      <div role="none" class="w-0.5 bg-(--callout-color)/50 rounded-sm" />
      {props.icon ?? (
        <Icon
          class={cn(
            "size-5 -me-0.5 fill-(--callout-color)",
            type() === "idea" ? "text-(--callout-color)" : "text-fd-card",
          )}
        />
      )}
      <div class="flex flex-col gap-2 min-w-0 flex-1">{props.children}</div>
    </div>
  );
}

/** The title of a callout. */
function CalloutTitle(props: ComponentProps<"p">): JSX.Element {
  return <p {...props} class={cn("font-medium my-0!", props.class)} />;
}

/** The body of a callout. */
function CalloutDescription(props: ComponentProps<"div">): JSX.Element {
  return (
    <div
      {...props}
      class={cn(
        "text-fd-muted-foreground prose-no-margin empty:hidden",
        props.class,
      )}
    />
  );
}

export type { CalloutType, CalloutContainerProps };
export { Callout, CalloutContainer, CalloutTitle, CalloutDescription };
