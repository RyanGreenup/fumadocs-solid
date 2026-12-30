import type { JSX } from "@solidjs/web";

import { MessageCircleIcon } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { buttonVariants } from "fumadocs-ui/components/ui/button";

import { cn } from "../../../lib/cn";
import { t } from "../../../lib/t";
import { useAIChat } from "./provider";

/** A floating button that opens the chat. */
function AIChatTrigger(props: { class?: string }): JSX.Element {
  const chat = useAIChat();
  return (
    <Button
      aria-expanded={chat.open ? "true" : "false"}
      class={cn(
        buttonVariants({ variant: "primary" }),
        "fixed inset-e-4 bottom-4 z-20 gap-2 rounded-lg px-4 py-2.5 shadow-(--shadow-popup) transition-[translate,opacity] motion-reduce:transition-none",
        chat.open && "translate-y-10 opacity-0",
        props.class,
      )}
      inert={chat.open}
      onClick={() => {
        chat.setOpen(!chat.open);
      }}
    >
      <MessageCircleIcon aria-hidden="true" class="size-4.5" />
      {t("Ask AI")}
    </Button>
  );
}

export { AIChatTrigger };
