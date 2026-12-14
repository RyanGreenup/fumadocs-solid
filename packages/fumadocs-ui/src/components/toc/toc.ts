import { definePrimitive } from "@ui-sdk/core";
import scrollIntoView from "scroll-into-view-if-needed";

export interface TOCEntry {
  url: string;
  depth: number;
  /** the number of a step in a list of steps */
  _step?: number;
}

export interface TOCItemInfo<T extends TOCEntry = TOCEntry> {
  id: string;
  active: boolean;
  /** active because it is the last heading above the view, not because it is visible */
  fallback: boolean;
  original: T;
}

export interface TOCOptions {
  items?: readonly TOCEntry[];
  /** only the top-most active heading counts as active */
  single?: boolean;
}

export interface TOCSpy {
  infos: () => TOCItemInfo[];
  subscribe: (listener: () => void) => () => void;
}

export type TOCTrackLayout = (track: HTMLElement, spy: TOCSpy) => () => void;

/** a heading is in view when this ratio of it is visible */
const VISIBLE_RATIO = 0.9;

export function getAnchorId(url: string): string | null {
  return url.startsWith("#") ? url.slice(1) : null;
}

export interface TOCState {
  activeId: string | undefined;
  visible: string[];
  active: string[];
}

export const toc = definePrimitive({
  name: "toc",
  options: { items: "value", single: "boolean" },
  state: (_options: TOCOptions): TOCState => ({
    activeId: undefined,
    visible: [],
    active: [],
  }),
  api: (context) => {
    const visible = new Set<string>();
    let activeId: string | undefined;
    let observer: IntersectionObserver | null = null;
    let watchers = 0;
    let cache:
      | {
          items: TOCOptions["items"];
          state: TOCState;
          value: TOCItemInfo[];
        }
      | undefined;

    const entries = () => context.options().items ?? [];

    const ids = () =>
      entries().flatMap((item) => {
        const id = getAnchorId(item.url);
        return id ? [id] : [];
      });

    const publish = () => {
      const single = context.options().single;
      const active = ids().filter((id) =>
        single || visible.size === 0 ? id === activeId : visible.has(id),
      );
      context.store.set({ activeId, visible: [...visible], active });
    };

    /** headings can pass the view without intersecting it, so measure instead of tracking entries */
    const findAbove = (root: DOMRectReadOnly | null) => {
      if (!root) return undefined;
      const center = (root.top + root.bottom) / 2;
      let found: string | undefined;
      for (const id of ids()) {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        if (!rect || rect.height === 0) continue;
        if (rect.top >= center) break;
        found = id;
      }
      return found;
    };

    const onIntersect = (changes: IntersectionObserverEntry[]) => {
      for (const change of changes) {
        if (change.intersectionRatio >= VISIBLE_RATIO)
          visible.add(change.target.id);
        else visible.delete(change.target.id);
      }
      if (activeId === undefined || !visible.has(activeId))
        activeId =
          ids().find((id) => visible.has(id)) ??
          findAbove(changes[0]?.rootBounds ?? null);
      publish();
    };

    const start = () => {
      observer = new IntersectionObserver(onIntersect, {
        threshold: VISIBLE_RATIO,
      });
      for (const id of ids()) {
        const element = document.getElementById(id);
        if (element) observer.observe(element);
      }
    };

    const stop = () => {
      observer?.disconnect();
      observer = null;
      visible.clear();
    };

    let items = context.options().items;
    let single = context.options().single;
    context.onOptions((options) => {
      if (options.single !== single) {
        single = options.single;
        publish();
      }
      if (options.items === items) return;
      items = options.items;
      activeId = undefined;
      if (!observer) return;
      stop();
      start();
      publish();
    });
    context.onDestroy(stop);

    return {
      select(id: string) {
        activeId = id;
        publish();
      },
      /** starts tracking headings until the returned function is called, shared by every caller */
      watch() {
        if (typeof IntersectionObserver === "undefined") return () => {};
        if (watchers++ === 0) start();
        let released = false;
        return () => {
          if (released) return;
          released = true;
          if (--watchers === 0) stop();
        };
      },
      infos(): TOCItemInfo[] {
        const { items } = context.options();
        const state = context.store.get();
        if (cache && cache.items === items && cache.state === state)
          return cache.value;

        const seen = new Set(state.visible);
        const value = (items ?? []).flatMap((original) => {
          const id = getAnchorId(original.url);
          if (!id) return [];
          const active = state.active.includes(id);
          return [{ id, active, fallback: active && !seen.has(id), original }];
        });
        cache = { items, state, value };
        return value;
      },
      subscribe: (listener: () => void) => context.store.subscribe(listener),
    };
  },
  slots: (slot) => ({
    root: slot({}),
    scrollArea: slot({}),
    list: slot({}),
    item: slot<{ value: string; autoScroll?: boolean }, { active: boolean }>({
      props: { value: "key", autoScroll: "boolean" },
      state: (state, part) => ({
        active: part.key !== undefined && isActive(state, part.key),
      }),
      attrs: (state, part) => {
        return {
          href: part.key,
          "data-active": String(isActive(state, part.key)),
          "aria-current":
            getAnchorId(part.key) === state.activeId ? "location" : undefined,
        };
      },
      on: {
        click: (_event, { api, key }) => {
          const id = getAnchorId(key);
          if (id) api.select(id);
        },
      },
      bind: (el, part) => {
        const id = getAnchorId(part.key);
        const unwatch = part.api.watch();
        if (id === null) return unwatch;

        let mounted = false;
        const follow = () => {
          if (part.props.autoScroll === false) return;
          if (part.store.get().activeId !== id) return;
          const boundary = el.closest('[data-slot="toc-scroll-area"]');
          if (!boundary) return;
          scrollIntoView(el, {
            behavior: mounted ? "smooth" : "instant",
            block: "center",
            inline: "center",
            scrollMode: "always",
            boundary,
          });
        };
        follow();
        mounted = true;
        const unsubscribe = part.store.subscribe(follow);
        return () => {
          unsubscribe();
          unwatch();
        };
      },
    }),
    track: slot<{ layout?: TOCTrackLayout }, object>({
      props: { layout: "value" },
      bind: (el, part) => {
        const layout = part.props.layout;
        if (!layout) return;
        return layout(el, {
          infos: part.api.infos,
          subscribe: part.api.subscribe,
        });
      },
    }),
  }),
  agent: { actions: ["select"] },
});

function isActive(state: TOCState, key: string): boolean {
  const id = getAnchorId(key);
  if (id === null) return false;
  return state.active.includes(id);
}
