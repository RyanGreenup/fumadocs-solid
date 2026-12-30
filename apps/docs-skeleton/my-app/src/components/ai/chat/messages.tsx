import type { JSX } from "@solidjs/web";
import type { UIMessage } from "ai";

import { Button } from "@ui-sdk/solid/button";
import { useContext, createMemo, For, Show } from "solid-js";

import { t } from "../../../lib/t";
import { Conversation, Turn } from "./conversation";
import { Message } from "./message";
import { stagger } from "./parts";
import { ChatContext } from "./provider";
import { isPending, Thinking, Failure } from "./status";

/** Groups each question with the messages that answer it. */
function turnsOf(messages: UIMessage[]): UIMessage[][] {
  const turns: UIMessage[][] = [];
  for (const message of messages.filter(({ role }) => role !== "system")) {
    const current = turns.at(-1);
    if (message.role === "user" || !current) {
      turns.push([message]);
    } else {
      current.push(message);
    }
  }
  return turns;
}

/** The conversation, or a welcome while it is empty. */
function AIChatMessages(props: { class?: string }): JSX.Element {
  const state = useContext(ChatContext);
  const last = createMemo(() => state.chat.messages.at(-1));
  const turns = createMemo(() => turnsOf(state.chat.messages));

  return (
    <Conversation class={props.class}>
      <For each={turns()} keyed={(turn) => turn[0].id} fallback={<Welcome />}>
        {(turn, index) => (
          <Turn>
            <For each={turn()} keyed={(message) => message.id}>
              {(message) => (
                <Message message={message()} last={message() === last()} />
              )}
            </For>
            <Show when={index() === turns().length - 1}>
              <Show when={state.busy && isPending(last())}>
                <Thinking />
              </Show>
              <Show when={state.chat.error}>
                {(error) => (
                  <Failure
                    reason={error().message}
                    onRetry={() => {
                      state.chat.regenerate().catch(reportError);
                    }}
                  />
                )}
              </Show>
            </Show>
          </Turn>
        )}
      </For>
    </Conversation>
  );
}

function Welcome(): JSX.Element {
  const state = useContext(ChatContext);
  return (
    <div class="mt-auto flex flex-col">
      <img
        src="/home/book.png"
        alt=""
        width="48"
        height="48"
        class="mb-3 [image-rendering:pixelated]"
      />
      <p class="text-xl font-semibold tracking-tight motion-safe:animate-fd-roll-in">
        {t("What do you want to know?")}
      </p>
      <p
        class="mt-1 text-sm text-fd-muted-foreground motion-safe:animate-fd-roll-in"
        style={stagger()}
      >
        {state.description ??
          t("Answers come from the docs, AI can make mistakes.")}
      </p>
      <ul
        aria-label={t("Suggestions", { note: "aria-label" })}
        class="mt-4 flex flex-wrap gap-1.5"
      >
        <For
          each={
            state.suggestions ?? [
              t("Summarize this page"),
              t("How do I get started?"),
              t("What can I customize?"),
            ]
          }
        >
          {(question) => (
            <li class="motion-safe:animate-fd-roll-in" style={stagger(100)}>
              <Button
                class="flex h-7 items-center rounded-lg border px-3 text-[13px] text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
                onClick={() => {
                  state.send(question);
                  state.input?.focus();
                }}
              >
                {question}
              </Button>
            </li>
          )}
        </For>
      </ul>
    </div>
  );
}

export { AIChatMessages };
