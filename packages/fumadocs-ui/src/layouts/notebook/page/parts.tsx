import type { ComponentProps } from "@solidjs/web";

import { Edit } from "@lucide/solid";
import { createEffect, createMemo, createSignal, omit, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

export function EditOnGitHub(props: ComponentProps<"a">) {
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

export function DocsBody(props: ComponentProps<"div">) {
  return <div {...props} class={cn("prose flex-1", props.class)} />;
}

export function DocsDescription(props: ComponentProps<"p">) {
  const content = createMemo(() => props.children);
  return (
    <Show when={content() !== undefined}>
      <p
        {...omit(props, "children")}
        class={cn("mb-8 text-lg text-fd-muted-foreground", props.class)}
      >
        {content()}
      </p>
    </Show>
  );
}

export function DocsTitle(props: ComponentProps<"h1">) {
  return (
    <h1 {...props} class={cn("text-[1.75em] font-semibold", props.class)} />
  );
}

export function PageLastUpdate(
  props: Omit<ComponentProps<"p">, "children"> & { date: Date },
) {
  const [date, setDate] = createSignal("");
  // Use the reader's time zone only after hydration.
  createEffect(
    () => props.date,
    (value) => {
      setDate(value.toLocaleDateString());
    },
  );

  return (
    <p
      {...omit(props, "date")}
      class={cn("text-sm text-fd-muted-foreground", props.class)}
    >
      {t("Last updated on")} {date()}
    </p>
  );
}
