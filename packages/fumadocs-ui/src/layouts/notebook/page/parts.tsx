import type { ComponentProps, JSX } from "@solidjs/web";

import { Edit } from "@lucide/solid";
import { createEffect, createMemo, createSignal, omit, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

/** A link to the source of the page on GitHub. */
export function EditOnGitHub(props: ComponentProps<"a">): JSX.Element {
  return (
    <a
      target="_blank"
      rel="noreferrer noopener"
      {...props}
      class={cn(
        buttonVariants({
          variant: "secondary",
          size: "sm",
        }),
        "gap-1.5 not-prose",
        props.class,
      )}
    >
      {props.children ?? (
        <>
          <Edit class="size-3.5" />
          {t("Edit on GitHub")}
        </>
      )}
    </a>
  );
}

/** The body of a page, with typography styles. */
export function DocsBody(props: ComponentProps<"div">): JSX.Element {
  return <div {...props} class={cn("prose flex-1", props.class)} />;
}

/** The description below the title of a page. */
export function DocsDescription(props: ComponentProps<"p">): JSX.Element {
  const content = createMemo(() => props.children);
  const rest = omit(props, "children");
  return (
    <Show when={content() !== undefined}>
      <p
        {...rest}
        class={cn("mb-8 text-lg text-fd-muted-foreground", props.class)}
      >
        {content()}
      </p>
    </Show>
  );
}

/** The title of a page. */
export function DocsTitle(props: ComponentProps<"h1">): JSX.Element {
  return (
    <h1 {...props} class={cn("text-[1.75em] font-semibold", props.class)}>
      {props.children}
    </h1>
  );
}

/** The date of the last change to a page, in the reader's own format. */
export function PageLastUpdate(
  props: Omit<ComponentProps<"p">, "children"> & { date: Date },
): JSX.Element {
  const [date, setDate] = createSignal("");
  // Use the reader's time zone only after hydration.
  createEffect(
    () => props.date,
    (value) => {
      setDate(value.toLocaleDateString());
    },
  );

  const rest = omit(props, "date");
  return (
    <p {...rest} class={cn("text-sm text-fd-muted-foreground", props.class)}>
      {t("Last updated on")} {date()}
    </p>
  );
}
