import type { JSX } from "@solidjs/web";

import { MessageCircle } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { createMemo, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { AIChatOptions } from ".";

/**
 * The place of AI chat, docked by the layout on wide viewports, and floating on smaller ones.
 */
function AIChatPanel(props: {
  open: boolean;
  class?: JSX.ClassValue;
  children: JSX.Element;
}): JSX.Element {
  const mounted = createMemo<boolean>(
    (previous) => previous === true || props.open,
  );

  return (
    <aside
      class={cn(
        "z-40 overflow-clip bg-fd-card text-fd-card-foreground layout:[--fd-ai-chat-width:min(--spacing(100),100vw---spacing(4))] transition-[width,margin,translate] duration-300 ease-in-out motion-reduce:transition-none max-xl:fixed max-xl:inset-y-2 max-xl:end-2 max-xl:w-(--fd-ai-chat-width) max-xl:rounded-2xl max-xl:border max-xl:shadow-xl",
        props.open
          ? "w-(--fd-ai-chat-width)"
          : // visible at once when opened, so it can take focus; hidden only after closing
            "invisible w-0 transition-[width,margin,translate,visibility] max-xl:translate-x-[calc(100%+--spacing(2))] rtl:max-xl:-translate-x-[calc(100%+--spacing(2))]",
        props.class,
      )}
    >
      {/* fixed width while resizing */}
      <div class="flex flex-col size-full xl:w-(--fd-ai-chat-width)">
        <Show when={mounted()}>{props.children}</Show>
      </div>
    </aside>
  );
}

/** a floating button toggling the chat, for layouts without one of their own */
function AIChatTrigger(props: AIChatOptions): JSX.Element {
  return (
    <Button
      aria-expanded={props.open ? "true" : "false"}
      class={cn(
        buttonVariants({ variant: "secondary" }),
        "fixed inset-e-4 bottom-4 z-20 gap-2 rounded-2xl text-fd-muted-foreground shadow-lg transition-[translate,opacity] motion-reduce:transition-none",
        props.open && "translate-y-10 opacity-0",
      )}
      inert={props.open}
      onClick={() => {
        props.onOpenChange(!props.open);
      }}
    >
      <MessageCircle aria-hidden="true" class="size-4.5" />
      {t("Ask AI")}
    </Button>
  );
}

/** The chat panel of a layout, when its options have one. */
function LayoutAIChat(props: {
  chat: AIChatOptions | undefined;
  class: JSX.ClassValue;
}): JSX.Element {
  return (
    <Show when={props.chat && "panel" in props.chat ? props.chat : undefined}>
      {(chat) => (
        <AIChatPanel open={chat().open} class={props.class}>
          {chat().panel}
        </AIChatPanel>
      )}
    </Show>
  );
}

export { AIChatPanel, AIChatTrigger, LayoutAIChat };
