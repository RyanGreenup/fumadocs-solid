import type { ComponentProps, JSX } from "@solidjs/web";

import { CopyCheckIcon, LinkIcon } from "@lucide/solid";
import { dynamic } from "@solidjs/web";
import { Button } from "@ui-sdk/solid/button";
import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { nonEmpty } from "@/utils/text";
import { useCopyButton } from "@/utils/use-copy-button";

import { buttonVariants } from "./ui/button";

type Types = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
type HeadingProps<T extends Types> = ComponentProps<"h1"> & { as?: T };

/** A heading that links to itself, with a button to copy the link. */
export function Heading<T extends Types = "h1">(
  props: HeadingProps<T>,
): JSX.Element {
  const Tag = dynamic(() => props.as ?? "h1");
  const id = (): string | undefined => nonEmpty(props.id);
  const [isChecked, onCopy] = useCopyButton(async () => {
    const url = new URL(globalThis.location.href);
    url.hash = id() ?? "";
    await navigator.clipboard.writeText(url.href);
  });

  const rest = omit(props, "as", "class", "children");
  return (
    <Tag
      {...rest}
      class={cn(
        id() !== undefined &&
          "group/heading flex scroll-m-28 flex-row items-center gap-1",
        props.class,
      )}
    >
      <Show when={id()} fallback={props.children}>
        <a data-card="" href={`#${id()}`}>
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
          <Show when={isChecked()} fallback={<LinkIcon />}>
            <CopyCheckIcon />
          </Show>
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
