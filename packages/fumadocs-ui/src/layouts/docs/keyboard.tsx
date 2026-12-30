import { X } from "@lucide/solid";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/solid/dialog";
import {
  type ShortcutInfo,
  formatShortcut,
  shortcuts,
  useShortcut,
} from "@ui-sdk/solid/shortcuts";
import { createEffect, createMemo, createSignal, For } from "solid-js";

import { SidebarTreeCursor } from "@/components/sidebar/cursor";
import { useSearchContext } from "@/contexts/search";
import { usePathname, useRouter } from "@/framework";
import { isActive } from "@/utils/urls";
import { useFooterItems } from "@/utils/use-footer-items";

const widgets = [
  "[role=tree]",
  "[role=tablist]",
  "[role=listbox]",
  "[role=menu]",
  "[role=menubar]",
  "[role=slider]",
  "[role=radiogroup]",
  "[role=toolbar]",
  "[role=grid]",
  "[role=treegrid]",
  "[role=dialog]",
  "[data-slot=timeline]",
  "[data-slot=carousel]",
  "[aria-roledescription=carousel]",
  "canvas",
  "input",
  "textarea",
  "select",
  "video",
  "audio",
  "[contenteditable]",
].join(",");

/** Whether plain arrow keys are free for page-level use: focus isn't in a widget or a scroller. */
export function isIdleFocus(): boolean {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement)
    return true;
  if (el.closest(widgets)) return false;
  if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 1)
    return false;
  return true;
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

function headings(): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>("#nd-page :is(h2, h3, h4)[id]"),
  ];
}

function goToHeading(delta: 1 | -1) {
  const list = headings();
  if (list.length === 0) return;
  const offset = 96;
  let index = list.findIndex((h) => h.contains(document.activeElement));
  if (index !== -1) {
    index += delta;
  } else if (delta === 1) {
    index = list.findIndex((h) => h.getBoundingClientRect().top > offset + 1);
  } else {
    index = list.findLastIndex(
      (h) => h.getBoundingClientRect().top < offset - 1,
    );
  }
  const target = list[index];
  if (!target) return;
  target.scrollIntoView({ block: "start" });
  history.replaceState(history.state, "", `#${target.id}`);
  const anchor = target.querySelector<HTMLElement>("a[href^='#']");
  if (anchor) anchor.focus({ preventScroll: true });
  else {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}

function mergeByDescription(
  rows: { keys: string; hint: string; description: string }[],
) {
  const merged = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const prev = merged.get(row.description);
    merged.set(
      row.description,
      prev ? { ...prev, hint: `${prev.hint} / ${row.hint}` } : row,
    );
  }
  return [...merged.values()];
}

/** Page-level keyboard shortcuts for the docs layout, and the `?` help dialog. */
export function DocsKeyboard() {
  const pathname = usePathname();
  const router = useRouter();
  const search = useSearchContext();
  const [helpOpen, setHelpOpen] = createSignal(false);
  const [listed, setListed] = createSignal<ShortcutInfo[]>([]);
  const pages = createMemo(() => useFooterItems());

  function sibling(delta: 1 | -1) {
    const list = pages();
    const index = list.findIndex((item) => isActive(item.url, pathname()));
    const item = index === -1 ? undefined : list[index + delta];
    if (item) router.push(item.url);
  }

  useShortcut("right", () => sibling(1), {
    allowInInput: false,
    when: isIdleFocus,
    description: "Next page",
  });
  useShortcut("left", () => sibling(-1), {
    allowInInput: false,
    when: isIdleFocus,
    description: "Previous page",
  });
  useShortcut("alt+shift+right", () => sibling(1), {
    allowInInput: true,
    description: "Next page, from anywhere",
  });
  useShortcut("alt+shift+left", () => sibling(-1), {
    allowInInput: true,
    description: "Previous page, from anywhere",
  });
  useShortcut("]", () => goToHeading(1), {
    description: "Next heading",
  });
  useShortcut("[", () => goToHeading(-1), {
    description: "Previous heading",
  });
  useShortcut("/", () => search.setOpenSearch(true), {
    when: () => search.enabled,
    description: "Search",
  });
  useShortcut(
    "?",
    () => {
      // A modal pauses page shortcuts, so read the list before it opens.
      setListed(shortcuts.list());
      setHelpOpen(true);
    },
    { description: "Show keyboard shortcuts" },
  );

  // After a client navigation, start the next Tab in the new page, unless the
  // reader is browsing the sidebar tree.
  createEffect(
    pathname,
    () => {
      // The hash and the new page's headings can land a few frames after the path.
      const attempt = (frames: number) => {
        // The drawer closes on navigation, so only the desktop tree keeps focus.
        if (document.activeElement?.closest("#nd-sidebar [role=tree]")) return;
        const hash = decodeURIComponent(location.hash.slice(1));
        const heading = hash ? document.getElementById(hash) : null;
        if (hash && !heading && frames > 0) {
          requestAnimationFrame(() => attempt(frames - 1));
          return;
        }
        const target =
          heading?.querySelector<HTMLElement>("a[href^='#']") ??
          heading ??
          document.querySelector<HTMLElement>("#nd-page h1");
        if (!target) return;
        if (!target.matches("a[href]")) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      };
      requestAnimationFrame(() => attempt(30));
    },
    { defer: true },
  );

  const rows = () =>
    mergeByDescription([
      ...listed().map((info) => ({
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
    <>
      <SidebarTreeCursor />
      <Dialog open={helpOpen()} onOpenChange={setHelpOpen}>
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
    </>
  );
}
