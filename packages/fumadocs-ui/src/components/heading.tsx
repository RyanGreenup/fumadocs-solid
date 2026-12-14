import { CopyCheckIcon, LinkIcon } from "@lucide/solid";
import { type ComponentProps, dynamic } from "@solidjs/web";
import { Button } from "@ui-sdk/solid/button";
import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { useCopyButton } from "@/utils/use-copy-button";

import { buttonVariants } from "./ui/button";

type Types = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
type HeadingProps<T extends Types> = ComponentProps<"h1"> & { as?: T };

export function Heading<T extends Types = "h1">(props: HeadingProps<T>) {
  const Tag = dynamic(() => props.as ?? "h1");
  const [isChecked, onCopy] = useCopyButton(() => {
    if (!props.id) return;

    const url = new URL(window.location.href);
    url.hash = props.id;
    return navigator.clipboard.writeText(url.href);
  });

  return (
    <Tag
      {...omit(props, "as", "class", "children")}
      class={cn(
        props.id &&
          "group/heading flex scroll-m-28 flex-row items-center gap-1",
        props.class,
      )}
    >
      <Show when={props.id} fallback={props.children}>
        <a data-card="" href={`#${props.id}`}>
          {props.children}
        </a>
        <Button
          aria-live="polite"
          class={cn(
            buttonVariants({ variant: "ghost", size: "icon-xs" }),
            "not-prose shrink-0 text-fd-muted-foreground opacity-0 transition-opacity group-hover/heading:opacity-100 focus-visible:opacity-100",
          )}
          onClick={onCopy}
        >
          {isChecked() ? <CopyCheckIcon /> : <LinkIcon />}
          <span class="sr-only">
            {isChecked()
              ? t("Copied Anchor Link", { note: "aria-label" })
              : t("Copy Anchor Link", { note: "aria-label" })}
          </span>
        </Button>
      </Show>
    </Tag>
  );
}
