import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import { ArrowUpIcon, SquareIcon } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { Field } from "@ui-sdk/solid/field";
import { Textarea } from "@ui-sdk/solid/textarea";
import {
  createSignal,
  onSettled,
  useContext,
  createMemo,
  createEffect,
  createUniqueId,
} from "solid-js";

import { cn } from "../../../lib/cn";
import { t } from "../../../lib/t";
import { IconSwap } from "./parts";
import { ChatContext } from "./provider";

const StorageKey = "__ai_search_input";

interface Draft {
  text: Accessor<string>;
  update: (value: string) => void;
}

/** The question being written, kept for the session's next visit. */
function useDraft(): Draft {
  const [text, setText] = createSignal("");
  onSettled(() => {
    try {
      setText(localStorage.getItem(StorageKey) ?? "");
    } catch {
      // Storage may be blocked.
    }
  });
  return {
    text,
    update: (value) => {
      setText(value);
      try {
        localStorage.setItem(StorageKey, value);
      } catch {
        // Storage may be blocked.
      }
    },
  };
}

/** Sends the question, or stops the answer while one is written. */
function SendButton(props: {
  empty: boolean;
  onStop: () => void;
}): JSX.Element {
  const state = useContext(ChatContext);
  return (
    <Button
      type={state.busy ? "button" : "submit"}
      aria-label={
        state.busy
          ? t("Stop", { note: "aria-label" })
          : t("Send", { note: "aria-label" })
      }
      disabled={!state.busy && props.empty}
      class="m-1.5 ms-1 flex size-7 shrink-0 items-center justify-center rounded-md bg-fd-primary text-fd-primary-foreground transition-[background-color,color,scale] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-90 disabled:bg-fd-accent disabled:text-fd-muted-foreground motion-reduce:transition-none"
      onClick={() => {
        if (state.busy) {
          state.chat.stop().catch(reportError);
          props.onStop();
        }
      }}
    >
      <IconSwap
        swapped={state.busy}
        from={<ArrowUpIcon class="size-4" stroke-width={2.25} />}
        to={<SquareIcon class="size-3 fill-current" />}
      />
    </Button>
  );
}

/** Tells an Enter that sends from one that only accepts an input method's text. */
function sendsOnEnter(event: KeyboardEvent): boolean {
  // Safari ends the composition before the keydown of the Enter that accepted
  // it; only keyCode still marks that key as the input method's.
  // oxlint-disable-next-line typescript/no-deprecated -- no replacement reports this
  if (event.isComposing || event.keyCode === 229) {
    return false;
  }
  return event.key === "Enter" && !event.shiftKey;
}

/** The box to ask a question in. */
function AIChatInput(props: { class?: string }): JSX.Element {
  const state = useContext(ChatContext);
  const draft = useDraft();
  const question = createMemo(() => draft.text().trim());
  const id = createUniqueId();
  let textarea!: HTMLTextAreaElement;

  onSettled(() => {
    state.input = textarea;
    return () => {
      if (state.input === textarea) {
        state.input = undefined;
      }
    };
  });

  createEffect(
    () => state.open,
    (open) => {
      if (open && !matchMedia("(pointer: coarse)").matches) {
        textarea.focus({ preventScroll: true });
      }
    },
  );

  return (
    <form
      class={cn(
        "flex items-end rounded-lg border bg-fd-popover text-fd-popover-foreground shadow-(--shadow-control) dark:shadow-none transition-[border-color,box-shadow] duration-200 focus-within:border-fd-ring focus-within:ring-4 focus-within:ring-fd-primary/5",
        props.class,
      )}
      onSubmit={(e) => {
        e.preventDefault();
        if (state.busy || question() === "") {
          return;
        }
        state.send(question());
        draft.update("");
      }}
    >
      <Field class="min-w-0 flex-1 text-sm">
        {/* A label, so a click on the padding focuses the text. */}
        <label for={id} class="grid cursor-text p-1.5 pe-0">
          <span class="sr-only">{t("Message")}</span>
          <Textarea
            id={id}
            ref={(el) => {
              textarea = el;
            }}
            rows={1}
            autoResize
            value={draft.text()}
            placeholder={
              state.chat.messages.length > 0
                ? t("Ask a follow-up")
                : t("Ask a question")
            }
            class="max-h-40 resize-none bg-transparent px-1.5 py-1 placeholder:text-fd-muted-foreground focus-visible:outline-hidden"
            onValueChange={draft.update}
            onKeyDown={(e) => {
              if (sendsOnEnter(e)) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
        </label>
      </Field>
      <SendButton
        empty={question() === ""}
        onStop={() => {
          textarea.focus();
        }}
      />
    </form>
  );
}

export { AIChatInput };
