import type { ComponentProps, JSX } from "@solidjs/web";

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
import { getHash } from "@/utils/urls";

type ChangeListener = (value: string) => void;
const listeners = new Map<string, Set<ChangeListener>>();

export interface TabsProps extends Omit<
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

export function TabsList(props: ComponentProps<typeof List>) {
  return <List aria-label={t("Tabs", { note: "aria-label" })} {...props} />;
}

export function TabsTrigger(props: TriggerProps) {
  const { triggers } = useContext(TabsContext);
  triggers.add(props);
  onCleanup(() => triggers.delete(props));
  return <TabsTab {...props} />;
}

export function Tabs(props: TabsProps) {
  let root: HTMLDivElement;
  const controller = createMemo(
    () => props.controller ?? createTabsController(),
  );
  const triggers = new Set<TriggerProps>();
  const panels = new Map<PanelProps, HTMLElement | undefined>();
  const context = { triggers, panels };
  let syncing = false;

  // Controller writes run the same change callback as user input. Don't echo them.
  function select(value: string) {
    syncing = true;
    try {
      controller().select(value);
    } finally {
      syncing = false;
    }
  }

  function receive(value: string) {
    for (const trigger of triggers) {
      if (trigger.value === value) {
        select(value);
        return;
      }
    }
  }

  createEffect(
    () => [props.groupId, props.persist] as const,
    ([groupId, persist]) => {
      if (!groupId) return;
      let previous: string | null = null;
      try {
        previous = sessionStorage.getItem(groupId);
        if (persist) previous ??= localStorage.getItem(groupId);
      } catch {
        // Storage can be blocked even when same-page synchronization works.
      }
      if (previous !== null) receive(previous);

      const group = listeners.get(groupId) ?? new Set<ChangeListener>();
      group.add(receive);
      listeners.set(groupId, group);
      return () => {
        group.delete(receive);
        if (!group.size) listeners.delete(groupId);
      };
    },
  );

  onSettled(() => {
    let frame: number | undefined;
    function openFromHash() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      const hash = getHash();
      if (!hash) return;
      for (const panel of panels.keys()) {
        if (panel.id === hash) {
          select(panel.value);
          root.scrollIntoView();
          return;
        }
      }

      const target = document.getElementById(hash);
      if (!target) return;
      for (const [panel, element] of panels) {
        if (!element?.contains(target)) continue;
        select(panel.value);
        frame = requestAnimationFrame(() => target.scrollIntoView());
        return;
      }
    }

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => {
      window.removeEventListener("hashchange", openFromHash);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  });

  function onValueChange(value: string | null) {
    if (value === null) return;
    props.onValueChange?.(value);
    if (syncing) return;

    if (props.updateAnchor) {
      for (const panel of panels.keys()) {
        if (panel.value === value && panel.id) {
          window.history.replaceState(window.history.state, "", `#${panel.id}`);
          break;
        }
      }
    }

    const groupId = props.groupId;
    if (!groupId) return;
    const group = listeners.get(groupId);
    if (group) {
      for (const listener of group) {
        if (listener !== receive) listener(value);
      }
    }
    try {
      sessionStorage.setItem(groupId, value);
      if (props.persist) localStorage.setItem(groupId, value);
    } catch {
      // Storage can be blocked; the selection still lasts until reload.
    }
  }

  return (
    <Root
      // fumadocs' tabs move focus with the arrow keys and select on Enter or Space
      activation="manual"
      {...omit(
        props,
        "groupId",
        "persist",
        "updateAnchor",
        "children",
        "onValueChange",
      )}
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

export function TabsContent(props: PanelProps) {
  const { panels } = useContext(TabsContext);
  // Track anchors even for unmounted panels. The SDK owns the ARIA panel id.
  panels.set(props, undefined);
  onCleanup(() => panels.delete(props));
  return (
    <TabsPanel
      {...omit(props, "id")}
      ref={(el) => {
        panels.set(props, el);
        mergeRefs<HTMLDivElement>(props.ref)(el);
      }}
    />
  );
}
