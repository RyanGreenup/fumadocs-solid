import type { JSX } from "@solidjs/web";

import { Check, Clipboard } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { t } from "@/utils/t";

/** A copy button that shows a check mark while `checked`. */
export function CopyTextButton(props: {
  checked: boolean;
  onClick: () => void;
}): JSX.Element {
  return (
    <Button
      data-checked={props.checked || undefined}
      class={buttonVariants({
        class:
          "hover:text-fd-accent-foreground data-checked:text-fd-accent-foreground",
        size: "icon-xs",
      })}
      aria-live="polite"
      onClick={() => {
        props.onClick();
      }}
    >
      <Show when={props.checked} fallback={<Clipboard />}>
        <Check />
      </Show>
      <span class="sr-only">
        {props.checked
          ? t("Copied Text", { note: "aria-label" })
          : t("Copy Text", { note: "aria-label" })}
      </span>
    </Button>
  );
}
