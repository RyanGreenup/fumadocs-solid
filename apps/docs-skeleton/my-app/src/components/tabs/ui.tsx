"use client";

import {
  Tabs as Root,
  TabsList as List,
  TabsPanel,
  TabsTab,
} from "@ui-sdk/react/tabs";
import {
  type ComponentProps,
  type ReactNode,
  createContext,
  use,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { mergeRefs } from "../../lib/merge-refs";
import { getHash } from "../../lib/urls";

type ChangeListener = (v: string) => void;
const listeners = new Map<string, Set<ChangeListener>>();

export interface TabsProps extends Omit<
  ComponentProps<typeof Root>,
  "onValueChange" | "children"
> {
  children?: ReactNode;

  /**
   * Identifier for Sharing value of tabs
   */
  groupId?: string;

  /**
   * Enable persistent
   */
  persist?: boolean;

  /**
   * If true, updates the URL hash based on the tab's id
   */
  updateAnchor?: boolean;

  onValueChange?: (value: string) => void;
}

const TabsContext = createContext<{
  valueToIdMap: Map<string, string>;
  /**
   * Mounted tab panels, mapped by their value.
   *
   * Only populated for panels that stay in the DOM (e.g. `keepMounted`), which is
   * what allows us to open the tab containing a hash target.
   */
  panels: Map<string, HTMLElement>;
  /**
   * Values of mounted triggers, unknown values from the tab group are ignored.
   */
  triggers: Set<string>;
} | null>(null);

function useTabContext() {
  const ctx = use(TabsContext);
  if (!ctx) throw new Error("You must wrap your component in <Tabs>");
  return ctx;
}

export const TabsList: typeof List = List;

export function TabsTrigger({
  value,
  ref,
  ...props
}: Omit<ComponentProps<typeof TabsTab>, "children"> & {
  children?: ReactNode;
}) {
  const { triggers } = useTabContext();

  return (
    <TabsTab
      ref={mergeRefs(ref, (element) => {
        if (element) triggers.add(value);
        else triggers.delete(value);
      })}
      value={value}
      {...props}
    />
  );
}

export function Tabs({
  ref,
  groupId,
  persist = false,
  updateAnchor = false,
  defaultValue,
  value: _value,
  onValueChange: _onValueChange,
  ...props
}: TabsProps) {
  const tabsRef = useRef<HTMLDivElement>(null);
  const valueToIdMap = useMemo(() => new Map<string, string>(), []);
  const panels = useMemo(() => new Map<string, HTMLElement>(), []);
  const triggers = useMemo(() => new Set<string>(), []);
  const [value, setValue] =
    _value === undefined
      ? // eslint-disable-next-line react-hooks/rules-of-hooks -- not supposed to change controlled/uncontrolled
        useState(defaultValue)
      : // eslint-disable-next-line react-hooks/rules-of-hooks -- not supposed to change controlled/uncontrolled
        [_value, (v: string) => _onValueChange?.(v)];

  const onChange = useEffectEvent((v: string) => {
    if (triggers.has(v)) setValue(v);
  });

  const openFromHash = useEffectEvent(() => {
    const hash = getHash();
    if (!hash) return;

    // hash points to a tab's own anchor id
    for (const [value, id] of valueToIdMap.entries()) {
      if (id === hash) {
        setValue(value);
        tabsRef.current?.scrollIntoView();
        return;
      }
    }

    // hash points to an element inside a mounted (e.g. `keepMounted`) panel,
    // open the tab it belongs to, then scroll to it once the panel is visible.
    const target = document.getElementById(hash);
    if (!target) return;

    for (const [value, panel] of panels.entries()) {
      if (!panel.contains(target)) continue;

      setValue(value);
      requestAnimationFrame(() => target.scrollIntoView());
      return;
    }
  });

  useLayoutEffect(() => {
    if (!groupId) return;
    let previous: string | null = null;
    try {
      previous = sessionStorage.getItem(groupId);
      if (persist) previous ??= localStorage.getItem(groupId);
    } catch {
      // blocked storage, the group starts from its default value
    }
    if (previous) onChange(previous);

    const groupListeners = listeners.get(groupId) ?? new Set();
    groupListeners.add(onChange);
    listeners.set(groupId, groupListeners);
    return () => {
      groupListeners.delete(onChange);
    };
  }, [groupId, persist]);

  useLayoutEffect(() => {
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  return (
    <Root
      // fumadocs' tabs move focus with the arrow keys and select on Enter or Space
      activation="manual"
      ref={mergeRefs(ref, tabsRef)}
      value={value}
      onValueChange={(v) => {
        if (v === null) return;
        if (updateAnchor) {
          const id = valueToIdMap.get(v);

          if (id) {
            window.history.replaceState(null, "", `#${id}`);
          }
        }

        if (groupId) {
          const groupListeners = listeners.get(groupId);
          if (groupListeners) {
            for (const listener of groupListeners) listener(v);
          }

          try {
            sessionStorage.setItem(groupId, v);
            if (persist) localStorage.setItem(groupId, v);
          } catch {
            // blocked storage, the value lasts until reloading
          }
        } else {
          setValue(v);
        }
      }}
      {...props}
    >
      <TabsContext
        value={useMemo(
          () => ({ valueToIdMap, panels, triggers }),
          [valueToIdMap, panels, triggers],
        )}
      >
        {props.children}
      </TabsContext>
    </Root>
  );
}

export function TabsContent({
  value,
  id,
  ref,
  ...props
}: ComponentProps<typeof TabsPanel>) {
  const { valueToIdMap, panels } = useTabContext();
  // `id` is the tab's URL hash, the panel keeps the primitive's id that triggers point `aria-controls` at
  if (id) valueToIdMap.set(value, id);

  return (
    <TabsPanel
      ref={mergeRefs(ref, (element) => {
        if (element) panels.set(value, element);
        else panels.delete(value);
      })}
      value={value}
      {...props}
    >
      {props.children}
    </TabsPanel>
  );
}
