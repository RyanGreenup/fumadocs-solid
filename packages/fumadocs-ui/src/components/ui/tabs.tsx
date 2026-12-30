import type { ComponentProps, JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import {
  createTabsController,
  Tabs as Root,
  TabsList as List,
  TabsPanel,
  TabsTab,
} from "@ui-sdk/solid/tabs";
import {
  createContext,
  createEffect,
  createMemo,
  omit,
  onCleanup,
  onSettled,
  useContext,
} from "solid-js";

import { mergeRefs } from "@/utils/merge-refs";
import { t } from "@/utils/t";
import { nonEmpty } from "@/utils/text";
import { getHash } from "@/utils/urls";

type ChangeListener = (value: string) => void;
const listeners = new Map<string, Set<ChangeListener>>();

interface TabsProps extends Omit<
  ComponentProps<typeof Root>,
  "onValueChange" | "children"
> {
  children?: JSX.Element;
  /** Share the selected value with other tab lists in this group. */
  groupId?: string;
  /** Keep the group selection across sessions. */
  persist?: boolean;
  /** Update the URL hash when a panel with an id is selected. */
  updateAnchor?: boolean;
  onValueChange?: ChangeListener;
}

type TriggerProps = Omit<ComponentProps<typeof TabsTab>, "children"> & {
  children?: JSX.Element;
};
type PanelProps = ComponentProps<typeof TabsPanel>;

const TabsContext = createContext<{
  triggers: Set<TriggerProps>;
  panels: Map<PanelProps, HTMLElement | undefined>;
}>();

/** The row of tabs, without styles. */
function TabsList(props: ComponentProps<typeof List>): JSX.Element {
  return <List aria-label={t("Tabs", { note: "aria-label" })} {...props} />;
}

/** The button that selects a panel, without styles. */
function TabsTrigger(props: TriggerProps): JSX.Element {
  const { triggers } = useContext(TabsContext);
  triggers.add(props);
  onCleanup(() => {
    triggers.delete(props);
  });
  return <TabsTab {...props} />;
}

function savedSelection(groupId: string, persist: boolean): string | undefined {
  try {
    const session = sessionStorage.getItem(groupId);
    const saved =
      session === null && persist ? localStorage.getItem(groupId) : session;
    return saved ?? undefined;
  } catch {
    // Storage can be blocked even when same-page synchronization works.
    return undefined;
  }
}

function saveSelection(groupId: string, value: string, persist: boolean): void {
  try {
    sessionStorage.setItem(groupId, value);
    if (persist) {
      localStorage.setItem(groupId, value);
    }
  } catch {
    // Storage can be blocked; the selection still lasts until reload.
  }
}

/** Restores the group's selection, then follows it until the returned function is called. */
function joinGroup(
  groupId: string,
  persist: boolean,
  receive: ChangeListener,
): () => void {
  const saved = savedSelection(groupId, persist);
  if (saved !== undefined) {
    receive(saved);
  }

  const group = listeners.get(groupId) ?? new Set<ChangeListener>();
  group.add(receive);
  listeners.set(groupId, group);
  return () => {
    group.delete(receive);
    if (group.size === 0) {
      listeners.delete(groupId);
    }
  };
}

/** Selects a value in every other tab list of the group. */
function broadcast(
  groupId: string,
  value: string,
  sender: ChangeListener,
): void {
  for (const listener of listeners.get(groupId) ?? []) {
    if (listener !== sender) {
      listener(value);
    }
  }
}

interface Selection {
  select: ChangeListener;
  /** Selects a value from the group, if this list has a tab for it. */
  receive: ChangeListener;
  isSyncing: () => boolean;
}

// Controller writes run the same change callback as user input. Don't echo them.
function createSelection(
  controller: Accessor<ReturnType<typeof createTabsController>>,
  triggers: Set<TriggerProps>,
): Selection {
  let syncing = false;
  function select(value: string): void {
    syncing = true;
    try {
      controller().select(value);
    } finally {
      syncing = false;
    }
  }
  return {
    select,
    receive(value) {
      if ([...triggers].some((trigger) => trigger.value === value)) {
        select(value);
      }
    },
    isSyncing: () => syncing,
  };
}

/** Points the URL hash at the selected panel, if it has an id. */
function replaceHash(panels: Iterable<PanelProps>, value: string): void {
  const panel = [...panels].find(
    (item) => item.value === value && nonEmpty(item.id) !== undefined,
  );
  if (panel) {
    globalThis.history.replaceState(
      globalThis.history.state,
      "",
      `#${panel.id}`,
    );
  }
}

interface HashTarget {
  panels: Map<PanelProps, HTMLElement | undefined>;
  select: (value: string) => void;
  /** Scrolls to the tabs after a panel is opened by its own id. */
  show: () => void;
}

/** Opens the panel that the URL hash names or points into, now and when it changes. */
function followHash({ panels, select, show }: HashTarget): () => void {
  let frame = 0;
  function openFromHash(): void {
    cancelAnimationFrame(frame);
    const hash = getHash();
    if (!hash) {
      return;
    }
    const anchor = [...panels.keys()].find((panel) => panel.id === hash);
    if (anchor) {
      select(anchor.value);
      show();
      return;
    }

    const target = document.querySelector(`#${CSS.escape(hash)}`) ?? undefined;
    const owner =
      target &&
      [...panels].find(([, element]) => element?.contains(target) === true);
    if (owner) {
      select(owner[0].value);
      frame = requestAnimationFrame(() => {
        target.scrollIntoView();
      });
    }
  }

  openFromHash();
  globalThis.addEventListener("hashchange", openFromHash);
  return () => {
    globalThis.removeEventListener("hashchange", openFromHash);
    cancelAnimationFrame(frame);
  };
}

/** Tabs without styles, which can share, save and link to the selection. */
function Tabs(props: TabsProps): JSX.Element {
  let root!: HTMLDivElement;
  const controller = createMemo(
    () => props.controller ?? createTabsController(),
  );
  const triggers = new Set<TriggerProps>();
  const panels = new Map<PanelProps, HTMLElement | undefined>();
  const context = { triggers, panels };
  const { select, receive, isSyncing } = createSelection(controller, triggers);

  createEffect(
    () => ({ groupId: nonEmpty(props.groupId), persist: props.persist }),
    ({ groupId, persist }) =>
      groupId === undefined
        ? undefined
        : joinGroup(groupId, persist === true, receive),
  );

  onSettled(() =>
    followHash({
      panels,
      select,
      show: () => {
        root.scrollIntoView();
      },
    }),
  );

  function onValueChange(value: string | null): void {
    if (value === null) {
      return;
    }
    props.onValueChange?.(value);
    if (isSyncing()) {
      return;
    }
    if (props.updateAnchor === true) {
      replaceHash(panels.keys(), value);
    }
    const groupId = nonEmpty(props.groupId);
    if (groupId !== undefined) {
      broadcast(groupId, value, receive);
      saveSelection(groupId, value, props.persist === true);
    }
  }

  const rest = omit(
    props,
    "groupId",
    "persist",
    "updateAnchor",
    "children",
    "onValueChange",
  );
  return (
    <Root
      // fumadocs' tabs move focus with the arrow keys and select on Enter or Space
      activation="manual"
      {...rest}
      ref={(el) => {
        root = el;
        mergeRefs<HTMLDivElement>(props.ref)(el);
      }}
      controller={controller()}
      onValueChange={onValueChange}
    >
      <TabsContext value={context}>{props.children}</TabsContext>
    </Root>
  );
}

/** The panel that shows while its tab is selected, without styles. */
function TabsContent(props: PanelProps): JSX.Element {
  const { panels } = useContext(TabsContext);
  // Track anchors even for unmounted panels. The SDK owns the ARIA panel id.
  panels.set(props, undefined);
  onCleanup(() => {
    panels.delete(props);
  });
  const rest = omit(props, "id");
  return (
    <TabsPanel
      {...rest}
      ref={(el) => {
        panels.set(props, el);
        mergeRefs<HTMLDivElement>(props.ref)(el);
      }}
    />
  );
}

export type { TabsProps };
export { TabsList, TabsTrigger, Tabs, TabsContent };
