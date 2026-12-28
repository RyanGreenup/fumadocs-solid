import type { JSX } from "@solidjs/web";
import type { AbstractChat, UIMessage } from "ai";

import {
  ArrowUpIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  MessageCircleIcon,
  RefreshCwIcon,
  SearchIcon,
  SquareIcon,
  SquarePenIcon,
  XIcon,
} from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/solid/collapsible";
import { Field } from "@ui-sdk/solid/field";
import { Textarea } from "@ui-sdk/solid/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { Link } from "fumadocs-ui/framework";
import { useCopyButton } from "fumadocs-ui/utils/use-copy-button";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  For,
  lazy,
  Loading,
  onSettled,
  Show,
  useContext,
} from "solid-js";

import { cn } from "../../../lib/cn";
import { t } from "../../../lib/t";
import { Conversation, Turn } from "./conversation";

export interface AIChatClientData {
  location: string;
  title: string;
}

export interface AIChatOptions<Message extends UIMessage = UIMessage> {
  chat: Pick<
    AbstractChat<Message>,
    "status" | "error" | "messages" | "sendMessage" | "regenerate" | "stop"
  > & { setMessages(messages: Message[]): void };
  toMessage?: (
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
  setOpen(open: boolean): void;
}

interface ChatState extends OpenState, AIChatOptions {
  readonly busy: boolean;
  send(text: string): void;
  input?: HTMLTextAreaElement;
}

const Markdown = lazy(() => import("./markdown"), { export: "Markdown" });
const ChatContext = createContext<ChatState>();

export function AIChatProvider<Message extends UIMessage>(
  props: AIChatOptions<Message> & { children: JSX.Element },
) {
  const [open, setOpen] = createSignal(false);
  // The context erases the message type, but each renderer stays with its chat.
  const options = props as unknown as AIChatOptions;
  const state: ChatState = {
    get open() {
      return open();
    },
    setOpen,
    get chat() {
      return options.chat;
    },
    get busy() {
      const status = options.chat.status;
      return status === "streaming" || status === "submitted";
    },
    get renderPart() {
      return options.renderPart;
    },
    get description() {
      return options.description;
    },
    get suggestions() {
      return options.suggestions;
    },
    send(text) {
      void Markdown.preload();
      void options.chat.sendMessage(
        options.toMessage?.(text) ?? {
          role: "user",
          parts: [
            {
              type: "data-client",
              data: {
                location: location.href,
                title: document.title,
              } satisfies AIChatClientData,
            },
            { type: "text", text },
          ],
        },
      );
    },
  };

  onSettled(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open()) {
        setOpen(false);
        e.preventDefault();
      } else if (e.key === "/" && (e.metaKey || e.ctrlKey) && !open()) {
        setOpen(true);
        e.preventDefault();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return <ChatContext value={state}>{props.children}</ChatContext>;
}

export function useAIChat(): OpenState {
  return useContext(ChatContext);
}

export function AIChatPanel() {
  return (
    <div class="flex size-full flex-col">
      <AIChatHeader />
      <AIChatMessages class="flex-1" />
      <AIChatInput class="mx-3 mb-3" />
    </div>
  );
}

export function AIChatHeader() {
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
            void state.chat.stop();
            state.chat.setMessages([]);
            state.input?.focus();
          }}
        >
          <SquarePenIcon />
        </Action>
      </Show>
      <Action label={t("Close")} onClick={() => state.setOpen(false)}>
        <XIcon />
      </Action>
    </div>
  );
}

export function AIChatMessages(props: { class?: string }) {
  const state = useContext(ChatContext);
  const last = createMemo(() => state.chat.messages.at(-1));
  const turns = createMemo(() => {
    const result: UIMessage[][] = [];
    let current: UIMessage[] | undefined;
    for (const message of state.chat.messages) {
      if (message.role === "system") continue;
      if (message.role === "user" || !current)
        result.push((current = [message]));
      else current.push(message);
    }
    return result;
  });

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
                    onRetry={() => void state.chat.regenerate()}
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

function Welcome() {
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

const StorageKey = "__ai_search_input";

export function AIChatInput(props: { class?: string }) {
  const state = useContext(ChatContext);
  const [input, setInput] = createSignal("");
  const text = createMemo(() => input().trim());
  let textarea!: HTMLTextAreaElement;

  function update(value: string) {
    setInput(value);
    try {
      localStorage.setItem(StorageKey, value);
    } catch {
      // Storage may be blocked.
    }
  }

  onSettled(() => {
    state.input = textarea;
    try {
      const draft = localStorage.getItem(StorageKey);
      if (draft) setInput(draft);
    } catch {
      // Storage may be blocked.
    }
    return () => {
      if (state.input === textarea) state.input = undefined;
    };
  });

  createEffect(
    () => state.open,
    (open) => {
      if (open && !matchMedia("(pointer: coarse)").matches)
        textarea.focus({ preventScroll: true });
    },
  );

  return (
    <form
      class={cn(
        "flex items-end gap-1 rounded-lg border bg-fd-popover p-1.5 text-fd-popover-foreground shadow-(--shadow-control) dark:shadow-none transition-[border-color,box-shadow] duration-200 focus-within:border-fd-ring focus-within:ring-4 focus-within:ring-fd-primary/5",
        props.class,
      )}
      onSubmit={(e) => {
        e.preventDefault();
        if (state.busy || !text()) return;
        state.send(text());
        update("");
      }}
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        textarea.focus();
      }}
    >
      <Field class="grid min-w-0 flex-1 text-sm">
        <Textarea
          ref={(el) => {
            textarea = el;
          }}
          rows={1}
          autoResize
          value={input()}
          aria-label={t("Message", { note: "aria-label" })}
          placeholder={
            state.chat.messages.length > 0
              ? t("Ask a follow-up")
              : t("Ask a question")
          }
          class="max-h-40 resize-none bg-transparent px-1.5 py-1 placeholder:text-fd-muted-foreground focus-visible:outline-hidden"
          onValueChange={update}
          onKeyDown={(e) => {
            // Safari can fire compositionend before this keydown.
            if (e.isComposing || e.keyCode === 229) return;
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
      </Field>
      <Button
        type={state.busy ? "button" : "submit"}
        aria-label={
          state.busy
            ? t("Stop", { note: "aria-label" })
            : t("Send", { note: "aria-label" })
        }
        disabled={!state.busy && !text()}
        class="flex size-7 shrink-0 items-center justify-center rounded-md bg-fd-primary text-fd-primary-foreground transition-[background-color,color,scale] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-90 disabled:bg-fd-accent disabled:text-fd-muted-foreground motion-reduce:transition-none"
        onClick={() => {
          if (!state.busy) return;
          void state.chat.stop();
          textarea.focus();
        }}
      >
        <IconSwap
          swapped={state.busy}
          from={<ArrowUpIcon class="size-4" stroke-width={2.25} />}
          to={<SquareIcon class="size-3 fill-current" />}
        />
      </Button>
    </form>
  );
}

export function AIChatTrigger(props: { class?: string }) {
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
      onClick={() => chat.setOpen(!chat.open)}
    >
      <MessageCircleIcon aria-hidden="true" class="size-4.5" />
      {t("Ask AI")}
    </Button>
  );
}

export function AIChatSources(props: {
  sources: { url: string; title?: string | null; label?: string | null }[];
}) {
  return (
    <Show when={props.sources.length > 0}>
      <ol
        aria-label={t("Sources", { note: "aria-label" })}
        class="flex flex-wrap gap-1.5"
      >
        <For each={props.sources}>
          {(source, index) => (
            <li class="motion-safe:animate-fd-roll-in" style={stagger()}>
              <Link
                href={source.url}
                class="flex h-7 max-w-56 items-center gap-1.5 rounded-lg border bg-fd-card ps-1.5 pe-2 text-xs text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
              >
                <span class="flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-md bg-fd-secondary px-1 font-mono text-[10.5px] tabular-nums">
                  {source.label ?? index() + 1}
                </span>
                <span class="truncate">{source.title ?? source.url}</span>
              </Link>
            </li>
          )}
        </For>
      </ol>
    </Show>
  );
}

export function AIChatSearch(props: {
  part: {
    state: string;
    input?: { query?: string };
    output?: { doc?: { url: string; title: string } | null }[];
  };
  live: boolean;
}) {
  const done = () => props.part.state === "output-available";
  const running = () => props.live && !props.part.state.startsWith("output-");
  const links = createMemo(() => {
    const result: { url: string; title: string }[] = [];
    if (done()) {
      for (const { doc } of props.part.output ?? []) {
        if (doc) result.push(doc);
      }
    }
    return result;
  });

  return (
    <Collapsible
      disabled={links().length === 0}
      class="motion-safe:animate-fd-fade-in"
    >
      <CollapsibleTrigger class="group/trigger -ms-1 flex max-w-full items-center gap-2 rounded-md py-0.5 ps-1 pe-1.5 text-start text-sm text-fd-muted-foreground transition-colors not-data-disabled:hover:text-fd-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-fd-ring">
        <span class="flex w-4 shrink-0 justify-center [&_svg]:size-3.5">
          {running() ? <Spinner /> : <SearchIcon />}
        </span>
        <span class={cn("shrink-0", running() && "motion-safe:animate-pulse")}>
          {props.part.state === "output-error" ? (
            <span class="text-fd-error">{t("Search failed")}</span>
          ) : done() ? (
            t("Searched")
          ) : props.live ? (
            t("Searching")
          ) : (
            t("Search stopped")
          )}
        </span>
        <Show when={props.part.input?.query}>
          {(query) => (
            <span class="truncate text-fd-muted-foreground/75">
              “{query()}”
            </span>
          )}
        </Show>
        <Show when={done()}>
          <span class="shrink-0 text-xs text-fd-muted-foreground/75 tabular-nums">
            {links().length === 1
              ? t("1 result")
              : t("{count} results", {
                  variables: { count: String(links().length) },
                })}
          </span>
        </Show>
        <ChevronRightIcon class="size-3.5 shrink-0 opacity-50 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-disabled/trigger:hidden group-data-open/trigger:rotate-90 rtl:rotate-180 motion-reduce:transition-none" />
      </CollapsibleTrigger>
      <CollapsiblePanel class="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none">
        <div class="ms-[7.5px] mt-1.5 flex flex-col gap-1 border-s ps-4 pb-1 text-xs text-fd-muted-foreground">
          <For each={links()}>
            {(doc) => (
              <Link
                href={doc.url}
                class="truncate transition-colors hover:text-fd-accent-foreground"
              >
                {doc.title}
              </Link>
            )}
          </For>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

function Message(props: { message: UIMessage; last: boolean }) {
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
          {(part) => {
            const content = createMemo(() => {
              const value = part();
              return value.type === "text" ? value : undefined;
            });
            return (
              <Show when={content()} fallback={state.renderPart?.(part, live)}>
                {(value) => (
                  <Show when={value().text}>
                    <Loading fallback={null}>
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
                onClick={() => void state.chat.regenerate()}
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

const small = "size-6 [&_svg]:size-3.5";

function isPending(message: UIMessage | undefined) {
  const part = message?.role === "assistant" ? message.parts.at(-1) : undefined;
  if (part?.type === "text") return part.text.length === 0;
  if (part && "toolCallId" in part) return part.state.startsWith("output-");
  return true;
}

function Thinking() {
  return (
    <div
      role="status"
      class="flex items-center gap-2 text-sm text-fd-muted-foreground motion-safe:animate-fd-fade-in"
      style={{ "animation-delay": "150ms", "animation-fill-mode": "backwards" }}
    >
      <Spinner />
      <span class="motion-safe:animate-pulse">{t("Thinking")}</span>
    </div>
  );
}

function Failure(props: { reason: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      class="flex items-center gap-3 rounded-lg bg-fd-error/5 py-2 ps-3 pe-2 text-sm ring-1 ring-fd-error/15 motion-safe:animate-fd-roll-in"
    >
      <span
        aria-hidden="true"
        class="size-1.5 shrink-0 rounded-full bg-fd-error"
      />
      <div class="min-w-0 flex-1">
        <p>{t("Something went wrong.")}</p>
        <p class="line-clamp-2 text-xs wrap-break-word text-fd-muted-foreground">
          {props.reason}
        </p>
      </div>
      <Button
        class={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "shrink-0",
        )}
        onClick={() => props.onRetry()}
      >
        {t("Try again")}
      </Button>
    </div>
  );
}

function Action(props: {
  label: string;
  class?: string;
  onClick: () => void;
  children: JSX.Element;
}) {
  return (
    <Tooltip type="label">
      <TooltipTrigger
        class={cn(
          buttonVariants({ variant: "ghost" }),
          "size-7 p-0 text-fd-muted-foreground [&_svg]:size-4",
          props.class,
        )}
        onClick={() => props.onClick()}
      >
        {props.children}
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        sideOffset={6}
        class="z-50 rounded-md border bg-fd-popover px-2 py-1 text-xs text-fd-popover-foreground shadow-(--shadow-popup) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none"
      >
        {props.label}
      </TooltipContent>
    </Tooltip>
  );
}

function CopyAction(props: { text: string }) {
  const [checked, copy] = useCopyButton(() =>
    navigator.clipboard.writeText(props.text),
  );
  return (
    <Action
      label={checked() ? t("Copied") : t("Copy")}
      class={small}
      onClick={copy}
    >
      <IconSwap swapped={checked()} from={<CopyIcon />} to={<CheckIcon />} />
    </Action>
  );
}

function IconSwap(props: {
  swapped: boolean;
  from: JSX.Element;
  to: JSX.Element;
}) {
  const layer =
    "col-start-1 row-start-1 flex transition-[opacity,scale,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
  const hidden = "scale-50 opacity-0 blur-[2px]";

  return (
    <span class="inline-grid place-items-center">
      <span
        aria-hidden={props.swapped ? "true" : "false"}
        class={cn(layer, props.swapped && hidden)}
      >
        {props.from}
      </span>
      <span
        aria-hidden={props.swapped ? "false" : "true"}
        class={cn(layer, !props.swapped && hidden)}
      >
        {props.to}
      </span>
    </span>
  );
}

const orbit = [1.6, 1.35, 1.15, 1, 0.85, 0.72, 0.6].map((r, i) => {
  const angle = (-i * 32 * Math.PI) / 180;
  return {
    cx: 8 + 5.5 * Math.sin(angle),
    cy: 8 - 5.5 * Math.cos(angle),
    r,
    opacity: 1 - i * 0.12,
  };
});

function Spinner() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      class="size-4 shrink-0 text-fd-primary motion-safe:animate-spin motion-safe:[animation-duration:1.2s]"
    >
      {orbit.map((dot) => (
        <circle {...dot} fill="currentColor" />
      ))}
    </svg>
  );
}

function stagger(base = 0): JSX.CSSProperties {
  return {
    "animation-delay": `calc(${base}ms + (sibling-index() - 1) * 50ms)`,
    "animation-fill-mode": "backwards",
  };
}

function textOf(message: UIMessage) {
  let text = "";
  for (const part of message.parts) {
    if (part.type === "text") text += part.text;
  }
  return text;
}
