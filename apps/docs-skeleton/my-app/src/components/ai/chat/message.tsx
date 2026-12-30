import type { JSX } from "@solidjs/web";
import type { UIMessage } from "ai";

import { RefreshCwIcon } from "@lucide/solid";
import { useContext, createMemo, Show, For, Loading } from "solid-js";

import { cn } from "../../../lib/cn";
import { t } from "../../../lib/t";
import { textOf, CopyAction, Action, small } from "./parts";
import { ChatContext, Markdown } from "./provider";

/** One question or answer, with its actions. */
function Message(props: { message: UIMessage; last: boolean }): JSX.Element {
  const state = useContext(ChatContext);
  const live = createMemo(() => props.last && state.busy);
  const text = createMemo(() => textOf(props.message));

  return (
    <Show
      when={props.message.role !== "user"}
      fallback={
        <div class="flex justify-end motion-safe:animate-fd-roll-in">
          <p class="max-w-[85%] rounded-xl bg-fd-secondary px-3 py-1.5 text-sm whitespace-pre-wrap wrap-break-word text-fd-secondary-foreground">
            {text()}
          </p>
        </div>
      }
    >
      <div class="group/message flex flex-col gap-3 empty:hidden">
        <For each={props.message.parts} keyed={false}>
          {(part, index) => {
            const content = createMemo(() => {
              const value = part();
              return value.type === "text" ? value : undefined;
            });
            return (
              <Show
                when={content()}
                fallback={state.renderPart(props.message.id, index, live)}
              >
                {(value) => (
                  <Show when={value().text}>
                    <Loading fallback="">
                      <Markdown
                        text={value().text}
                        live={live() && value().state === "streaming"}
                      />
                    </Loading>
                  </Show>
                )}
              </Show>
            );
          }}
        </For>
        <Show when={!live() && text()}>
          <div
            class={cn(
              "-ms-1.25 -mt-1 flex items-center motion-safe:animate-fd-fade-in",
              !props.last &&
                "opacity-0 transition-opacity group-focus-within/message:opacity-100 group-hover/message:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100",
            )}
          >
            <CopyAction text={text()} />
            <Show when={props.last}>
              <Action
                label={t("Retry")}
                class={small}
                onClick={() => {
                  state.chat.regenerate().catch(reportError);
                }}
              >
                <RefreshCwIcon />
              </Action>
            </Show>
          </div>
        </Show>
      </div>
    </Show>
  );
}

export { Message };
