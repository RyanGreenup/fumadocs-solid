import type { JSX } from "@solidjs/web";

import { Check, LinkIcon } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { t } from "@/utils/t";
import { useCopyButton } from "@/utils/use-copy-button";

/** A button that copies the link to the element with this id. */
export function CopyLinkButton(props: { id: string }): JSX.Element {
  const [checked, onClick] = useCopyButton(() => {
    const url = new URL(globalThis.location.href);
    url.hash = props.id;
    return navigator.clipboard.writeText(url.toString());
  });

  return (
    <Button
      aria-live="polite"
      class={buttonVariants({
        variant: "ghost",
        class: "text-fd-muted-foreground me-2",
      })}
      onClick={onClick}
    >
      <Show when={checked()} fallback={<LinkIcon class="size-3.5" />}>
        <Check class="size-3.5" />
      </Show>
      <span class="sr-only">
        {checked()
          ? t("Copied Link", { note: "aria-label" })
          : t("Copy Link", { note: "aria-label" })}
      </span>
    </Button>
  );
}
