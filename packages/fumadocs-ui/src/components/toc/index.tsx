import type { JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import {
  createParts,
  type PartProps,
  usePart,
  usePrimitive,
} from "@ui-sdk/solid/primitive";
import {
  type Accessor,
  createContext,
  createEffect,
  createSignal,
  omit,
  useContext,
} from "solid-js";

import { cn } from "@/utils/cn";

import { toc, type TOCItemInfo as Info, type TOCOptions } from "./toc";

export type TOCItemInfo = Info<TOCItemType>;

type Selector<T> = (items: TOCItemInfo[]) => T;
const TOCContext = createContext<{
  items: TOCItemType[];
  infos: Accessor<TOCItemInfo[]>;
  selected: WeakMap<Selector<unknown>, unknown>;
}>();

const parts = createParts(toc, {
  scrollArea: "div",
  list: "div",
  item: "a",
  track: "div",
});

export const TOCList = parts.List;
export const TOCTrack = parts.Track;

export function useTOCItems(): TOCItemType[] {
  return useContext(TOCContext)?.items ?? [];
}

export interface TOCProviderProps extends Pick<TOCOptions, "single"> {
  toc: TOCItemType[];
  children?: JSX.Element;
}

export function TOCProvider(props: TOCProviderProps) {
  const handle = usePrimitive(toc, () => ({
    items: props.toc,
    single: props.single,
  }));
  const [infos, setInfos] = createSignal<TOCItemInfo[]>([]);
  const context = {
    get items() {
      return props.toc;
    },
    infos,
    selected: new WeakMap<Selector<unknown>, unknown>(),
  };

  createEffect(
    () => props.toc,
    () => {
      const update = () => setInfos(handle.api.infos() as TOCItemInfo[]);
      update();
      return handle.api.subscribe(update);
    },
  );

  return (
    <TOCContext value={context}>
      {usePart(handle, "root", undefined, {
        get children() {
          return props.children;
        },
        render: (root) => root.children,
      })}
    </TOCContext>
  );
}

/** Read a selection in JSX or a memo. Equal selections retain their identity. */
export function useTOCSelector<T>(
  select: Selector<T>,
  isEqual: (a: T, b: T) => boolean = Object.is,
): T {
  const context = useContext(TOCContext);
  if (!context)
    throw new Error("Component must be used under <TOCProvider />.");
  const value = select(context.infos());
  if (isEqual === Object.is) return value;
  const cache = context.selected;
  if (cache.has(select)) {
    const previous = cache.get(select) as T;
    if (isEqual(previous, value)) return previous;
  }
  cache.set(select, value);
  return value;
}

const selectItems = (items: TOCItemInfo[]) => items;
const selectActiveId = (items: TOCItemInfo[]) =>
  items.find((item) => item.active)?.id;
const selectActiveIds = (items: TOCItemInfo[]) =>
  items.filter((item) => item.active).map((item) => item.id);

export function useItems(): TOCItemInfo[] {
  return useTOCSelector(selectItems);
}

/** The id of the top-most active heading. */
export function useActiveAnchor(): string | undefined {
  return useTOCSelector(selectActiveId);
}

/** The ids of every active heading. */
export function useActiveAnchors(): string[] {
  return useTOCSelector(
    selectActiveIds,
    (a, b) => a.length === b.length && a.every((id, i) => id === b[i]),
  );
}

export type TOCItemProps = Omit<PartProps<"a", { active: boolean }>, "href"> & {
  href: string;
  /** Scroll the item into view of the TOC when it becomes active. */
  autoScroll?: boolean;
};

export function TOCItem(props: TOCItemProps) {
  return <parts.Item value={props.href} {...omit(props, "href")} />;
}

export function TOCScrollArea(props: PartProps<"div">) {
  return (
    <parts.ScrollArea
      {...props}
      class={(state) =>
        cn(
          "relative min-h-0 text-sm overflow-x-clip overflow-y-auto overscroll-contain [scrollbar-width:none] mask-[linear-gradient(to_bottom,transparent,white_16px,white_calc(100%-16px),transparent)] py-3",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}
