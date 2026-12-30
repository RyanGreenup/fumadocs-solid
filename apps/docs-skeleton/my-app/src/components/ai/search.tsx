import type { JSX } from "@solidjs/web";

import { AbstractChat, DefaultChatTransport } from "ai";
import { merge, onSettled, Show } from "solid-js";

import type { AIChatOptions } from "./chat";
import type { ChatUIMessage } from "./search-state";

import { AIChatProvider, AIChatSearch } from "./chat";
import { SearchChatState } from "./search-state";

class SearchChat extends AbstractChat<ChatUIMessage> {}

function createSearchChat(): AIChatOptions<ChatUIMessage>["chat"] {
  const state = new SearchChatState();
  const chat = new SearchChat({
    id: "search",
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    state,
  });

  onSettled(() => () => {
    state.cancel();
    chat.stop().catch(reportError);
  });

  return merge(state.view, {
    sendMessage: chat.sendMessage,
    regenerate: chat.regenerate,
    stop: chat.stop,
    setMessages: (value: ChatUIMessage[]) => {
      chat.messages = value;
      chat.clearError();
    },
  });
}

type ToMessage = AIChatOptions<ChatUIMessage>["toMessage"];

/** Sends the page that the reader is on with the question. */
const toMessage: ToMessage = (text) => ({
  role: "user",
  parts: [
    {
      type: "data-client",
      data: { location: location.href, title: document.title },
    },
    { type: "text", text },
  ],
});

/** Gives the docs assistant to the panel and trigger inside it. */
function AIChat(props: { children: JSX.Element }): JSX.Element {
  const chat = createSearchChat();

  return (
    <AIChatProvider chat={chat} renderPart={renderPart} toMessage={toMessage}>
      {props.children}
    </AIChatProvider>
  );
}

type SearchToolPart = Extract<
  ChatUIMessage["parts"][number],
  { type: "tool-search" }
>;

function renderPart(
  part: () => ChatUIMessage["parts"][number],
  live: () => boolean,
): JSX.Element {
  const search = (): SearchToolPart | undefined => {
    const value = part();
    return value.type === "tool-search" ? value : undefined;
  };
  return (
    <Show when={search()}>
      {(value) => <AIChatSearch part={value()} live={live()} />}
    </Show>
  );
}

export { AIChat };
export { AIChatPanel, AIChatTrigger, useAIChat } from "./chat";
export type { ChatUIMessage, SearchTool } from "./search-state";
