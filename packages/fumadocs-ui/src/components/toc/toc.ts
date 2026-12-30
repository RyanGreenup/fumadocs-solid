import { definePrimitive } from "@ui-sdk/core";
import scrollIntoView from "scroll-into-view-if-needed";

interface TOCEntry {
  url: string;
  depth: number;
  /** the number of a step in a list of steps */
  _step?: number;
}

interface TOCItemInfo<T extends TOCEntry = TOCEntry> {
  id: string;
  active: boolean;
  /** active because it is the last heading above the view, not because it is visible */
  fallback: boolean;
  original: T;
}

interface TOCOptions {
  items?: readonly TOCEntry[];
  /** only the top-most active heading counts as active */
  single?: boolean;
}

interface TOCSpy {
  infos: () => TOCItemInfo[];
  subscribe: (listener: () => void) => () => void;
}

type TOCTrackLayout = (track: HTMLElement, spy: TOCSpy) => () => void;

/** a heading is in view when this ratio of it is visible */
const VISIBLE_RATIO = 0.9;

/** The id of the heading that a hash link points to. */
function getAnchorId(url: string): string | undefined {
  return url.startsWith("#") ? url.slice(1) : undefined;
}

/** The number of a step, or `undefined` for an ordinary heading. */
function stepOf({ _step: step }: TOCEntry): number | undefined {
  return step;
}

interface TOCState {
  activeId: string | undefined;
  visible: string[];
  active: string[];
}

interface InfoCache {
  items: TOCOptions["items"];
  state: TOCState;
  value: TOCItemInfo[];
}

function toInfos(items: readonly TOCEntry[], state: TOCState): TOCItemInfo[] {
  const seen = new Set(state.visible);
  return items.flatMap((original) => {
    const id = getAnchorId(original.url);
    if (id === undefined || id === "") {
      return [];
    }
    const active = state.active.includes(id);
    return [{ id, active, fallback: active && !seen.has(id), original }];
  });
}

function findHeading(id: string): Element | undefined {
  return document.querySelector(`#${CSS.escape(id)}`) ?? undefined;
}

/** headings can pass the view without intersecting it, so measure instead of tracking entries */
function findAbove(
  ids: string[],
  root: DOMRectReadOnly | null | undefined,
): string | undefined {
  if (!root) {
    return undefined;
  }
  const center = (root.top + root.bottom) / 2;
  const headings = ids.flatMap((id) => {
    const rect = findHeading(id)?.getBoundingClientRect();
    return rect && rect.height !== 0 ? [{ id, top: rect.top }] : [];
  });
  const below = headings.findIndex(({ top }) => top >= center);
  return headings.at(below === -1 ? -1 : below - headings.length - 1)?.id;
}

function recordVisible(
  visible: Set<string>,
  changes: IntersectionObserverEntry[],
): void {
  for (const { intersectionRatio, target } of changes) {
    if (intersectionRatio >= VISIBLE_RATIO) {
      visible.add(target.id);
    } else {
      visible.delete(target.id);
    }
  }
}

interface Tracked {
  activeId: string | undefined;
  visible: string[];
}

interface Tracker {
  publish: () => void;
  select: (id: string) => void;
  /** forgets the active heading and observes the current ones */
  reset: () => void;
  stop: () => void;
  watch: () => () => void;
}

/** Observes which headings are in view, while at least one caller watches. */
function createTracker(
  ids: () => string[],
  onChange: (tracked: Tracked) => void,
): Tracker {
  const visible = new Set<string>();
  const state: { activeId?: string; observer?: IntersectionObserver } = {};
  let watchers = 0;

  const publish = (): void => {
    onChange({ activeId: state.activeId, visible: [...visible] });
  };
  const select = (id: string | undefined): void => {
    state.activeId = id;
    publish();
  };

  const onIntersect = (changes: IntersectionObserverEntry[]): void => {
    recordVisible(visible, changes);
    const { activeId } = state;
    select(
      activeId !== undefined && visible.has(activeId)
        ? activeId
        : (ids().find((id) => visible.has(id)) ??
            findAbove(ids(), changes[0]?.rootBounds)),
    );
  };

  const start = (): void => {
    const observer = new IntersectionObserver(onIntersect, {
      threshold: VISIBLE_RATIO,
    });
    state.observer = observer;
    for (const heading of ids().map((id) => findHeading(id))) {
      if (heading) {
        observer.observe(heading);
      }
    }
  };
  const stop = (): void => {
    state.observer?.disconnect();
    state.observer = undefined;
    visible.clear();
  };

  return {
    publish,
    select,
    stop,
    reset: () => {
      state.activeId = undefined;
      if (state.observer) {
        stop();
        start();
        publish();
      }
    },
    watch: () => {
      let watching = typeof IntersectionObserver !== "undefined";
      if (watching) {
        if (watchers === 0) {
          start();
        }
        watchers += 1;
      }
      return () => {
        if (!watching) {
          return;
        }
        watching = false;
        watchers -= 1;
        if (watchers === 0) {
          stop();
        }
      };
    },
  };
}

const toc = definePrimitive({
  name: "toc",
  options: { items: "value", single: "boolean" },
  state: (_options: TOCOptions): TOCState => ({
    activeId: undefined,
    visible: [],
    active: [],
  }),
  api: (context) => {
    let cache!: InfoCache | undefined;

    const ids = (): string[] =>
      (context.options().items ?? []).flatMap((item) => {
        const id = getAnchorId(item.url);
        return id === undefined || id === "" ? [] : [id];
      });
    const tracker = createTracker(ids, ({ activeId, visible }) => {
      const { single } = context.options();
      const active = ids().filter((id) =>
        single === true || visible.length === 0
          ? id === activeId
          : visible.includes(id),
      );
      context.store.set({ activeId, visible, active });
    });

    let last = context.options();
    context.onOptions((options) => {
      const previous = last;
      last = options;
      if (options.single !== previous.single) {
        tracker.publish();
      }
      if (options.items !== previous.items) {
        tracker.reset();
      }
    });
    context.onDestroy(tracker.stop);

    return {
      select: (id: string): void => {
        tracker.select(id);
      },
      /** starts tracking headings until the returned function is called, shared by every caller */
      watch: tracker.watch,
      infos: (): TOCItemInfo[] => {
        const { items } = context.options();
        const state = context.store.get();
        if (cache?.items !== items || cache?.state !== state) {
          cache = { items, state, value: toInfos(items ?? [], state) };
        }
        return cache.value;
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
      attrs: (state, part) => ({
        href: part.key,
        "data-active": String(isActive(state, part.key)),
        "aria-current":
          getAnchorId(part.key) === state.activeId ? "location" : undefined,
      }),
      on: {
        click: (_event, { api, key }) => {
          const id = getAnchorId(key);
          if (id !== undefined && id !== "") {
            api.select(id);
          }
        },
      },
      bind: (el, part) => {
        const id = getAnchorId(part.key);
        const unwatch = part.api.watch();
        if (id === undefined) {
          return unwatch;
        }

        let mounted = false;
        const follow = (): void => {
          if (part.props.autoScroll === false) {
            return;
          }
          if (part.store.get().activeId !== id) {
            return;
          }
          const boundary = el.closest('[data-slot="toc-scroll-area"]');
          if (!boundary) {
            return;
          }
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
        const { layout } = part.props;
        return layout?.(el, {
          infos: () => part.api.infos(),
          subscribe: part.api.subscribe,
        });
      },
    }),
  }),
  agent: { actions: ["select"] },
});

function isActive(state: TOCState, key: string): boolean {
  const id = getAnchorId(key);
  return id !== undefined && state.active.includes(id);
}

export type {
  TOCEntry,
  TOCItemInfo,
  TOCOptions,
  TOCSpy,
  TOCTrackLayout,
  TOCState,
};
export { getAnchorId, stepOf, toc };
