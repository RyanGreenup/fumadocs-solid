import type { JSX } from "@solidjs/web";
import type { AbstractChat, UIMessage } from "ai";

import {
  createContext,
  createSignal,
  lazy,
  onSettled,
  Show,
  useContext,
} from "solid-js";

const Markdown = lazy(() => import("./markdown"), {
  export: "Markdown",
});

interface AIChatOptions<Message extends UIMessage = UIMessage> {
  chat: Pick<
    AbstractChat<Message>,
    "status" | "error" | "messages" | "sendMessage" | "regenerate" | "stop"
  > & { setMessages: (messages: Message[]) => void };
  /** Turns the text of a question into the message to send. */
  toMessage: (
    text: string,
  ) => Parameters<AbstractChat<Message>["sendMessage"]>[0];
  /** Called once per part. Read the accessors in JSX, so the part updates in place. */
  renderPart?: (
    part: () => Message["parts"][number],
    live: () => boolean,
  ) => JSX.Element;
  description?: JSX.Element;
  suggestions?: string[];
}

interface OpenState {
  readonly open: boolean;
  setOpen: (open: boolean) => void;
}

/** What the panel reads of the chat. Only the provider knows the type of its messages. */
interface ChatState
  extends OpenState, Pick<AIChatOptions, "description" | "suggestions"> {
  readonly chat: Pick<
    AIChatOptions["chat"],
    "status" | "error" | "messages" | "regenerate" | "stop"
  >;
  readonly busy: boolean;
  send: (text: string) => void;
  clear: () => void;
  renderPart: (
    messageId: string,
    index: number,
    live: () => boolean,
  ) => JSX.Element;
  input?: HTMLTextAreaElement;
}

const ChatContext = createContext<ChatState>();

/** Opens the chat with Ctrl or Command and slash, and closes it with Escape. */
function listenForShortcuts(state: OpenState): () => void {
  const onKeyDown = (event: KeyboardEvent): void => {
    const opens = event.key === "/" && (event.metaKey || event.ctrlKey);
    if (state.open ? event.key === "Escape" : opens) {
      state.setOpen(!state.open);
      event.preventDefault();
    }
  };
  globalThis.addEventListener("keydown", onKeyDown);
  return () => {
    globalThis.removeEventListener("keydown", onKeyDown);
  };
}

/** Gives a chat to the panel, its trigger and the keyboard shortcuts. */
function AIChatProvider<Message extends UIMessage>(
  props: AIChatOptions<Message> & { children: JSX.Element },
): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const state: ChatState = {
    get open() {
      return open();
    },
    setOpen: (value) => {
      setOpen(value);
    },
    get chat() {
      return props.chat;
    },
    get busy() {
      const { status } = props.chat;
      return status === "streaming" || status === "submitted";
    },
    get description() {
      return props.description;
    },
    get suggestions() {
      return props.suggestions;
    },
    send: (text) => {
      Markdown.preload().catch(reportError);
      props.chat.sendMessage(props.toMessage(text)).catch(reportError);
    },
    clear: () => {
      props.chat.stop().catch(reportError);
      props.chat.setMessages([]);
    },
    renderPart: (messageId, index, live) => (
      <Show
        when={
          props.chat.messages.find((message) => message.id === messageId)
            ?.parts[index]
        }
      >
        {(part) => <>{props.renderPart?.(part, live)}</>}
      </Show>
    ),
  };

  onSettled(() => listenForShortcuts(state));

  return <ChatContext value={state}>{props.children}</ChatContext>;
}

/** Reads and changes whether the chat panel is open. */
function useAIChat(): OpenState {
  return useContext(ChatContext);
}

export type { AIChatOptions };
export { Markdown, ChatContext, AIChatProvider, useAIChat };
