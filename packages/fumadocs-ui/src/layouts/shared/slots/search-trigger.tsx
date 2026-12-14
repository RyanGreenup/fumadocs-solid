import type { ComponentProps } from "@solidjs/web";

import { Search } from "@lucide/solid";
import { DialogTrigger } from "@ui-sdk/solid/dialog";
import { For, omit, Show } from "solid-js";

import { type ButtonProps, buttonVariants } from "@/components/ui/button";
import { useSearchContext } from "@/contexts/search";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

export interface SearchTriggerProps
  extends Omit<ComponentProps<"button">, "color">, ButtonProps {
  hideIfDisabled?: boolean;
}

export function SearchTrigger(props: SearchTriggerProps) {
  const search = useSearchContext();
  return (
    <Show when={!props.hideIfDisabled || search.enabled}>
      <DialogTrigger
        controller={search.dialogController}
        type="button"
        data-search=""
        aria-label={t("Open Search", { note: "aria-label" })}
        {...omit(
          props,
          "hideIfDisabled",
          "size",
          "color",
          "variant",
          "class",
          "children",
        )}
        style={props.style || undefined}
        disabled={props.disabled === "" || props.disabled}
        class={cn(
          buttonVariants({
            size: props.size ?? "icon-sm",
            variant: props.variant ?? props.color ?? "ghost",
          }),
          props.class,
        )}
      >
        <Search />
      </DialogTrigger>
    </Show>
  );
}

export interface FullSearchTriggerProps extends ComponentProps<"button"> {
  hideIfDisabled?: boolean;
}

export function FullSearchTrigger(props: FullSearchTriggerProps) {
  const search = useSearchContext();
  return (
    <Show when={!props.hideIfDisabled || search.enabled}>
      <DialogTrigger
        controller={search.dialogController}
        type="button"
        data-search-full=""
        {...omit(props, "hideIfDisabled", "class", "children")}
        style={props.style || undefined}
        disabled={props.disabled === "" || props.disabled}
        class={cn(
          "inline-flex items-center gap-2 rounded-lg border bg-fd-secondary/50 p-1.5 ps-2 text-sm text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground",
          props.class,
        )}
      >
        <Search class="size-4" />
        {t("Search")}
        <div class="ms-auto inline-flex gap-0.5">
          <For each={search.hotKey}>
            {(key) => (
              <kbd class="rounded-md border bg-fd-background px-1.5">
                {key.display}
              </kbd>
            )}
          </For>
        </div>
      </DialogTrigger>
    </Show>
  );
}
