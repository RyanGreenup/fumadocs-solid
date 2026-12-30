import type { ComponentProps, JSX } from "@solidjs/web";

import { Command } from "@ui-sdk/solid/command";
import { DialogContent, DialogTitle } from "@ui-sdk/solid/dialog";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { createSignal, omit, onSettled } from "solid-js";

import { cn } from "@/utils/cn";
import { mergeRefs } from "@/utils/merge-refs";
import { t } from "@/utils/t";

import { partClass, useSearch } from "./context";

/** The search dialog itself. It gives focus back to where it came from. */
function SearchDialogContent(
  props: Omit<ComponentProps<typeof DialogContent>, "children"> & {
    children?: JSX.Element;
    onKeyDownCapture?: (event: KeyboardEvent) => void;
  },
): JSX.Element {
  const [returnFocus, setReturnFocus] = createSignal<HTMLElement | "none">(
    "none",
  );
  function onFocusIn(this: HTMLElement, event: FocusEvent): void {
    const from = event.relatedTarget;
    if (from instanceof Node && this.contains(from)) {
      return;
    }
    setReturnFocus(from instanceof HTMLElement ? from : "none");
  }
  const rest = omit(props, "children", "onKeyDownCapture", "ref");
  return (
    <DialogContent
      // opened by the hotkey from <body>, close without moving focus onto the page
      finalFocus={returnFocus()}
      {...rest}
      // the content mounts on open, so listen from its ref
      ref={(el) => {
        el.addEventListener("focusin", onFocusIn);
        mergeRefs<HTMLDivElement>(props.ref)(el);
      }}
      class={(state) =>
        cn(
          "fixed m-0 p-0 left-1/2 top-4 md:top-[max(--spacing(4),calc(50%-250px))] z-50 w-[calc(100%-1rem)] max-w-screen-sm -translate-x-1/2 rounded-xl border bg-fd-popover text-fd-popover-foreground shadow-2xl overflow-hidden data-closed:animate-fd-dialog-out data-open:animate-fd-dialog-in focus-visible:outline-hidden",
          partClass(props.class, state),
        )
      }
    >
      <DialogTitle class="sr-only">{t("Search")}</DialogTitle>
      <SearchCommand onKeyDownCapture={props.onKeyDownCapture}>
        {props.children}
      </SearchCommand>
    </DialogContent>
  );
}

function SearchCommand(props: {
  children?: JSX.Element;
  onKeyDownCapture?: (event: KeyboardEvent) => void;
}): JSX.Element {
  let element!: HTMLDivElement;
  const search = useSearch();
  // Command normally uses the first Escape to clear the query.
  function onKeyDown(event: KeyboardEvent): void {
    props.onKeyDownCapture?.(event);
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    search.onOpenChange(false);
  }
  onSettled(() => {
    element.addEventListener("keydown", onKeyDown, true);
    return () => {
      element.removeEventListener("keydown", onKeyDown, true);
    };
  });

  // Alt+J/K move through the results like Down/Up, without leaving the home row.
  function arrow(key: "ArrowDown" | "ArrowUp"): void {
    element
      .querySelector("input")
      ?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
  }
  const layer = { layer: () => element, allowInInput: true, repeat: true };
  useShortcut(
    "alt+j",
    () => {
      arrow("ArrowDown");
    },
    {
      ...layer,
      description: "Search: next result",
    },
  );
  useShortcut(
    "alt+k",
    () => {
      arrow("ArrowUp");
    },
    {
      ...layer,
      description: "Search: previous result",
    },
  );

  return (
    <Command
      ref={(el) => {
        element = el;
      }}
      filter={false}
      autoHighlight
      query={search.search}
      onQueryChange={search.onSearchChange}
      status={search.isLoading ? "loading" : "idle"}
      class="*:not-first:border-t *:data-[empty=true]:border-t-0"
    >
      {props.children}
    </Command>
  );
}

export { SearchDialogContent };
