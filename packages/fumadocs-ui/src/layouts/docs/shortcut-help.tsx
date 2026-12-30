import type { JSX } from "@solidjs/web";
import type { ShortcutInfo } from "@ui-sdk/solid/shortcuts";

import { X } from "@lucide/solid";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/solid/dialog";
import { formatShortcut } from "@ui-sdk/solid/shortcuts";
import { For } from "solid-js";

interface ShortcutRow {
  keys: string;
  hint: string;
  description: string;
}

/** Built-in hotkeys that don't go through the shortcut registry, listed for the help dialog. */
const builtIn: { keys: string; description: string }[] = [
  { keys: "mod+k", description: "Search" },
  { keys: "mod+b", description: "Collapse or expand the sidebar" },
  { keys: "d", description: "Toggle light and dark mode" },
  {
    keys: "y",
    description: "Code block: copy it (or middle-click it)",
  },
  { keys: "up down", description: "Sidebar tree: move between pages" },
  {
    keys: "right left",
    description: "Sidebar tree: expand, collapse or go to the parent",
  },
];

/** Shortcuts registered by components that don't take a description. */
const unnamed: Record<string, string> = {
  m: "Open the page actions (Markdown, GitHub, AI)",
};

function mergeByDescription(rows: ShortcutRow[]): ShortcutRow[] {
  const merged = new Map<string, ShortcutRow>();
  for (const row of rows) {
    const prev = merged.get(row.description);
    merged.set(
      row.description,
      prev ? { ...prev, hint: `${prev.hint} / ${row.hint}` } : row,
    );
  }
  return [...merged.values()];
}

/** The dialog that lists the keyboard shortcuts of the page. */
export function ShortcutHelp(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shortcuts: ShortcutInfo[];
}): JSX.Element {
  const rows = (): ShortcutRow[] =>
    mergeByDescription([
      ...props.shortcuts.map((info) => ({
        keys: info.keys,
        hint: info.hint,
        description: info.description ?? unnamed[info.keys] ?? info.keys,
      })),
      ...builtIn.map((item) => ({
        keys: item.keys,
        hint: item.keys
          .split(" ")
          .map((keys) => formatShortcut(keys))
          .join(" / "),
        description: item.description,
      })),
    ]);

  return (
    <Dialog
      open={props.open}
      onOpenChange={(value) => {
        props.onOpenChange(value);
      }}
    >
      <DialogBackdrop class="fixed inset-0 z-50 bg-fd-overlay backdrop-blur-xs data-open:animate-fd-fade-in data-closed:animate-fd-fade-out" />
      <DialogContent class="fixed left-1/2 top-[10vh] z-50 flex max-h-[80vh] w-[98vw] max-w-lg -translate-x-1/2 flex-col rounded-xl border bg-fd-popover text-fd-popover-foreground shadow-lg data-open:animate-fd-dialog-in data-closed:animate-fd-dialog-out">
        <div class="flex items-center gap-2 border-b p-4">
          <DialogTitle class="font-medium">Keyboard shortcuts</DialogTitle>
          <DialogClose
            aria-label="Close"
            class="ms-auto rounded-md p-1 text-fd-muted-foreground hover:bg-fd-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
          >
            <X class="size-4" />
          </DialogClose>
        </div>
        <DialogDescription class="sr-only">
          Keys that work on every docs page.
        </DialogDescription>
        <dl class="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 overflow-y-auto p-4 text-sm">
          <For each={rows()}>
            {(row) => (
              <>
                <dt class="text-fd-muted-foreground">{row.description}</dt>
                <dd class="text-end">
                  <kbd class="rounded border bg-fd-muted px-1.5 py-0.5 font-mono text-xs">
                    {row.hint}
                  </kbd>
                </dd>
              </>
            )}
          </For>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
