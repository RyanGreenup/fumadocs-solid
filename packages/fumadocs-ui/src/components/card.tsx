import type { ComponentProps, JSX } from "@solidjs/web";

import { dynamic } from "@solidjs/web";
import { omit, Show } from "solid-js";

import { Link } from "@/framework";
import { cn } from "@/utils/cn";

/** A two-column grid of cards. */
export function Cards(props: ComponentProps<"div">): JSX.Element {
  return (
    <div
      {...props}
      class={cn("grid grid-cols-2 gap-3 @container", props.class)}
    />
  );
}

export type CardProps = Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "title" | "ref"
> & {
  ref?: (element: HTMLAnchorElement | HTMLDivElement) => void;
  icon?: JSX.Element;
  title: JSX.Element;
  description?: JSX.Element;
  href?: string;
  external?: boolean;
};

/** A titled box, which links to `href` when it is given. */
export function Card(props: CardProps): JSX.Element {
  const Container = dynamic(() =>
    props.href !== undefined && props.href !== "" ? Link : "div",
  );

  const rest = omit(
    props,
    "icon",
    "title",
    "description",
    "class",
    "children",
    "external",
  );
  return (
    <Container
      {...rest}
      external={
        props.href !== undefined && props.href !== ""
          ? props.external
          : undefined
      }
      data-card=""
      class={cn(
        "block rounded-xl border bg-fd-card p-4 text-fd-card-foreground transition-colors @max-lg:col-span-full",
        props.href !== undefined &&
          props.href !== "" &&
          "hover:bg-fd-accent/80",
        props.class,
      )}
    >
      <Show when={props.icon}>
        {(icon) => (
          <div class="not-prose mb-2 w-fit shadow-md rounded-lg border bg-fd-muted p-1.5 text-fd-muted-foreground [&_svg]:size-4">
            {icon()}
          </div>
        )}
      </Show>
      <h3 class="not-prose mb-1 text-sm font-medium">{props.title}</h3>
      <Show when={props.description}>
        {(description) => (
          <p class="my-0! text-sm text-fd-muted-foreground">{description()}</p>
        )}
      </Show>
      <div class="text-sm text-fd-muted-foreground prose-no-margin empty:hidden">
        {props.children}
      </div>
    </Container>
  );
}
