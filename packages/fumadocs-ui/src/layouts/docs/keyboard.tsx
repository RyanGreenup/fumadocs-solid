import type { JSX } from "@solidjs/web";
import type { ShortcutInfo } from "@ui-sdk/solid/shortcuts";

import { shortcuts, useShortcut } from "@ui-sdk/solid/shortcuts";
import { createEffect, createMemo, createSignal } from "solid-js";

import { SidebarTreeCursor } from "@/components/sidebar/cursor";
import { useSearchContext } from "@/contexts/search";
import { usePathname, useRouter } from "@/framework";
import { isActive } from "@/utils/urls";
import { useFooterItems } from "@/utils/use-footer-items";

import { ShortcutHelp } from "./shortcut-help";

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
function isIdleFocus(): boolean {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) {
    return true;
  }
  if (el.closest(widgets)) {
    return false;
  }
  if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 1) {
    return false;
  }
  return true;
}

function headings(): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>("#nd-page :is(h2, h3, h4)[id]"),
  ];
}

function goToHeading(delta: 1 | -1): void {
  const list = headings();
  if (list.length === 0) {
    return;
  }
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
  const target = index === -1 ? undefined : list.at(index);
  if (!target) {
    return;
  }
  target.scrollIntoView({ block: "start" });
  history.replaceState(history.state, "", `#${target.id}`);
  const anchor = target.querySelector<HTMLElement>("a[href^='#']");
  if (anchor) {
    anchor.focus({ preventScroll: true });
  } else {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}

/**
 * Focuses the heading in the URL's hash, or else the title of the page. The
 * hash and the new page's headings can land a few frames after the path.
 */
function focusPage(frames: number): void {
  // The drawer closes on navigation, so only the desktop tree keeps focus.
  if (document.activeElement?.closest("#nd-sidebar [role=tree]")) {
    return;
  }
  const hash = decodeURIComponent(location.hash.slice(1));
  const heading = hash
    ? document.querySelector<HTMLElement>(`#${CSS.escape(hash)}`)
    : undefined;
  if (hash && !heading && frames > 0) {
    requestAnimationFrame(() => {
      focusPage(frames - 1);
    });
    return;
  }
  const target =
    heading?.querySelector<HTMLElement>("a[href^='#']") ??
    heading ??
    document.querySelector<HTMLElement>("#nd-page h1");
  if (!target) {
    return;
  }
  if (!target.matches("a[href]")) {
    target.tabIndex = -1;
  }
  target.focus({ preventScroll: true });
}

/** Shortcuts to the previous and next page. */
function usePageShortcuts(): void {
  const pathname = usePathname();
  const router = useRouter();
  const pages = createMemo(() => useFooterItems());

  function sibling(delta: 1 | -1): void {
    const list = pages();
    const index = list.findIndex((item) => isActive(item.url, pathname()));
    const item = index === -1 ? undefined : list[index + delta];
    if (item) {
      router.push(item.url);
    }
  }

  useShortcut(
    "right",
    () => {
      sibling(1);
    },
    {
      allowInInput: false,
      when: isIdleFocus,
      description: "Next page",
    },
  );
  useShortcut(
    "left",
    () => {
      sibling(-1);
    },
    {
      allowInInput: false,
      when: isIdleFocus,
      description: "Previous page",
    },
  );
  useShortcut(
    "alt+shift+right",
    () => {
      sibling(1);
    },
    {
      allowInInput: true,
      description: "Next page, from anywhere",
    },
  );
  useShortcut(
    "alt+shift+left",
    () => {
      sibling(-1);
    },
    {
      allowInInput: true,
      description: "Previous page, from anywhere",
    },
  );
}

/** Shortcuts to the headings of the page, and to the search. */
function useContentShortcuts(): void {
  const search = useSearchContext();
  useShortcut(
    "]",
    () => {
      goToHeading(1);
    },
    {
      description: "Next heading",
    },
  );
  useShortcut(
    "[",
    () => {
      goToHeading(-1);
    },
    {
      description: "Previous heading",
    },
  );
  useShortcut(
    "/",
    () => {
      search.setOpenSearch(true);
    },
    {
      when: () => search.enabled,
      description: "Search",
    },
  );
}

/** Page-level keyboard shortcuts for the docs layout, and the `?` help dialog. */
function DocsKeyboard(): JSX.Element {
  const pathname = usePathname();
  const [helpOpen, setHelpOpen] = createSignal(false);
  const [listed, setListed] = createSignal<ShortcutInfo[]>([]);
  usePageShortcuts();
  useContentShortcuts();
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
      requestAnimationFrame(() => {
        focusPage(30);
      });
    },
    { defer: true },
  );

  return (
    <>
      <SidebarTreeCursor />
      <ShortcutHelp
        open={helpOpen()}
        onOpenChange={(value) => {
          setHelpOpen(value);
        }}
        shortcuts={listed()}
      />
    </>
  );
}

export { isIdleFocus, DocsKeyboard };
