import type { JSX } from "@solidjs/web";
import type { UIMessage } from "ai";

import { Button } from "@ui-sdk/solid/button";
import { buttonVariants } from "fumadocs-ui/components/ui/button";

import { cn } from "../../../lib/cn";
import { t } from "../../../lib/t";
import { Spinner } from "./parts";

/**
 * Whether the answer has nothing to read yet, so the panel shows that it is
 * thinking.
 */
function isPending(message: UIMessage | undefined): boolean {
  const part = message?.role === "assistant" ? message.parts.at(-1) : undefined;
  if (part?.type === "text") {
    return part.text.length === 0;
  }
  if (part && "toolCallId" in part) {
    return part.state.startsWith("output-");
  }
  return true;
}

/** Shown until the next part of an answer arrives. */
function Thinking(): JSX.Element {
  return (
    <output
      class="flex items-center gap-2 text-sm text-fd-muted-foreground motion-safe:animate-fd-fade-in"
      style={{ "animation-delay": "150ms", "animation-fill-mode": "backwards" }}
    >
      <Spinner />
      <span class="motion-safe:animate-pulse">{t("Thinking")}</span>
    </output>
  );
}

/** Why an answer failed, with a button to try again. */
function Failure(props: { reason: string; onRetry: () => void }): JSX.Element {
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
        onClick={() => {
          props.onRetry();
        }}
      >
        {t("Try again")}
      </Button>
    </div>
  );
}

export { isPending, Thinking, Failure };
