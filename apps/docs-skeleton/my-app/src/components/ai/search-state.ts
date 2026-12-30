import type { ChatState, ChatStatus, InferUITool, Tool, UIMessage } from "ai";
import type { Store, StoreSetter } from "solid-js";

import { createStore, reconcile } from "solid-js";

interface AIChatClientData {
  location: string;
  title: string;
}

type SearchTool = Tool<
  { query: string; limit: number },
  { doc?: { url: string; title: string } | null }[]
>;

type ChatUIMessage = UIMessage<
  never,
  { client: AIChatClientData },
  { search: InferUITool<SearchTool> }
>;

type View = Pick<ChatState<ChatUIMessage>, "messages" | "status" | "error">;

// `structuredClone` itself fails when it is called as a method.
const snapshot = <Value>(value: Value): Value => structuredClone(value);

/**
 * The SDK mutates its stream in place and reads writes synchronously.
 * Publish snapshots to Solid without replacing settled messages on every token.
 */
class SearchChatState implements ChatState<ChatUIMessage> {
  public readonly view: Store<View>;
  public readonly snapshot = snapshot;
  private readonly setView: StoreSetter<View>;
  private currentMessages: ChatUIMessage[] = [];
  private currentStatus: ChatStatus = "ready";
  private currentError: Error | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private pending: number | undefined;

  public constructor() {
    const [view, setView] = createStore<View>({
      messages: [],
      status: "ready",
      error: undefined,
    });
    this.view = view;
    this.setView = setView;
  }

  public get status(): ChatStatus {
    return this.currentStatus;
  }

  public set status(value: ChatStatus) {
    this.currentStatus = value;
    if (value !== "streaming") {
      this.publish();
    }
    this.setView((view) => {
      view.status = value;
    });
  }

  public get error(): Error | undefined {
    return this.currentError;
  }

  public set error(value: Error | undefined) {
    this.currentError = value;
    this.setView((view) => {
      view.error = value;
    });
  }

  public get messages(): ChatUIMessage[] {
    return this.currentMessages;
  }

  public set messages(value: ChatUIMessage[]) {
    this.cancel();
    this.currentMessages = value;
    this.setView((view) => {
      reconcile(structuredClone(value), "id")(view.messages);
    });
  }

  public pushMessage(message: ChatUIMessage): void {
    this.publish();
    this.currentMessages.push(message);
    this.setView((view) => {
      view.messages.push(structuredClone(message));
    });
  }

  public popMessage(): void {
    this.publish();
    this.currentMessages.pop();
    this.setView((view) => {
      view.messages.pop();
    });
  }

  public replaceMessage(index: number, message: ChatUIMessage): void {
    this.currentMessages[index] = message;
    if (this.pending === index) {
      return;
    }
    this.publish();
    this.pending = index;
    if (this.currentStatus === "streaming") {
      this.timer = setTimeout(() => {
        this.publish();
      }, 40);
    } else {
      this.publish();
    }
  }

  /** Drops a snapshot that waits to be published. */
  public cancel(): void {
    clearTimeout(this.timer);
    this.pending = undefined;
  }

  private publish(): void {
    const index = this.pending;
    if (index === undefined) {
      return;
    }
    this.cancel();
    const message = structuredClone(this.currentMessages[index]);
    this.setView((view) => {
      reconcile(message)(view.messages[index]);
    });
  }
}

export type { SearchTool, ChatUIMessage };
export { SearchChatState };
