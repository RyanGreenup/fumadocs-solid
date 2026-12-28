import type { JSX } from "@solidjs/web";

import {
  AbstractChat,
  type ChatState,
  type ChatStatus,
  DefaultChatTransport,
  type InferUITool,
  type Tool,
  type UIMessage,
} from "ai";
import { createStore, merge, onSettled, reconcile, Show } from "solid-js";

import { type AIChatClientData, AIChatProvider, AIChatSearch } from "./chat";

export { AIChatPanel, AIChatTrigger, useAIChat } from "./chat";

export type SearchTool = Tool<
  { query: string; limit: number },
  { doc?: { url: string; title: string } | null }[]
>;

export type ChatUIMessage = UIMessage<
  never,
  { client: AIChatClientData },
  { search: InferUITool<SearchTool> }
>;

class SearchChat extends AbstractChat<ChatUIMessage> {}

function createSearchChat() {
  // The SDK mutates its stream in place and reads writes synchronously.
  // Publish snapshots to Solid without replacing settled messages on every token.
  let messages: ChatUIMessage[] = [];
  let status: ChatStatus = "ready";
  let error: Error | undefined;
  const [view, setView] = createStore<
    Pick<ChatState<ChatUIMessage>, "messages" | "status" | "error">
  >({ messages: [], status, error });
  let timer: number | undefined;
  let pending: number | undefined;

  function publish() {
    if (pending === undefined) return;
    clearTimeout(timer);
    const index = pending;
    pending = undefined;
    const message = structuredClone(messages[index]);
    setView((s) => {
      reconcile(message)(s.messages[index]);
    });
  }

  const chat = new SearchChat({
    id: "search",
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    state: {
      get status() {
        return status;
      },
      set status(value) {
        status = value;
        if (value !== "streaming") publish();
        setView((s) => {
          s.status = value;
        });
      },
      get error() {
        return error;
      },
      set error(value) {
        error = value;
        setView((s) => {
          s.error = value;
        });
      },
      get messages() {
        return messages;
      },
      set messages(value) {
        clearTimeout(timer);
        pending = undefined;
        messages = value;
        setView((s) => {
          reconcile(structuredClone(value), "id")(s.messages);
        });
      },
      pushMessage(message) {
        publish();
        messages.push(message);
        setView((s) => {
          s.messages.push(structuredClone(message));
        });
      },
      popMessage() {
        publish();
        messages.pop();
        setView((s) => {
          s.messages.pop();
        });
      },
      replaceMessage(index, message) {
        messages[index] = message;
        if (pending === index) return;
        publish();
        pending = index;
        if (status === "streaming") timer = window.setTimeout(publish, 40);
        else publish();
      },
      snapshot: (value) => structuredClone(value),
    },
  });

  onSettled(() => () => {
    clearTimeout(timer);
    pending = undefined;
    void chat.stop();
  });

  return merge(view, {
    sendMessage: chat.sendMessage,
    regenerate: chat.regenerate,
    stop: chat.stop,
    setMessages(value: ChatUIMessage[]) {
      chat.messages = value;
      chat.clearError();
    },
  });
}

export function AIChat(props: { children: JSX.Element }) {
  const chat = createSearchChat();

  return (
    <AIChatProvider chat={chat} renderPart={renderPart}>
      {props.children}
    </AIChatProvider>
  );
}

function renderPart(
  part: () => ChatUIMessage["parts"][number],
  live: () => boolean,
) {
  const search = () => {
    const value = part();
    return value.type === "tool-search" ? value : undefined;
  };
  return (
    <Show when={search()}>
      {(value) => <AIChatSearch part={value()} live={live()} />}
    </Show>
  );
}
