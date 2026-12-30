import type { JSX } from "@solidjs/web";

import { SquarePenIcon, XIcon } from "@lucide/solid";
import { useContext, createMemo, Show } from "solid-js";

import { t } from "../../../lib/t";
import { textOf, Action } from "./parts";
import { ChatContext } from "./provider";

/**
 * The title of the conversation, with buttons to start again and to close it.
 */
function AIChatHeader(): JSX.Element {
  const state = useContext(ChatContext);
  const first = createMemo(() =>
    state.chat.messages.find((message) => message.role === "user"),
  );
  const title = createMemo(() => {
    const question = first();
    return question ? textOf(question) : t("Ask AI");
  });

  return (
    <div class="flex h-12 shrink-0 items-center gap-0.5 ps-3 pe-1.5">
      <Show when={title()} keyed>
        {(text) => (
          <p class="flex-1 truncate text-sm text-fd-muted-foreground motion-safe:animate-fd-roll-in">
            {text}
          </p>
        )}
      </Show>
      <Show when={first()}>
        <Action
          label={t("New chat")}
          class="motion-safe:animate-fd-popover-in"
          onClick={() => {
            state.clear();
            state.input?.focus();
          }}
        >
          <SquarePenIcon />
        </Action>
      </Show>
      <Action
        label={t("Close")}
        onClick={() => {
          state.setOpen(false);
        }}
      >
        <XIcon />
      </Action>
    </div>
  );
}

export { AIChatHeader };
