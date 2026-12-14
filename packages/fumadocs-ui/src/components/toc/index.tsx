"use client";
import type { TOCItemType } from "fumadocs-core/toc";

import {
  createParts,
  usePart,
  usePrimitive,
  type PartProps,
} from "@ui-sdk/react/primitive";
import {
  type ReactNode,
  createContext,
  use,
  useRef,
  useSyncExternalStore,
} from "react";

import { cn } from "@/utils/cn";

import { toc, type TOCItemInfo as Info, type TOCOptions } from "./toc";

export type TOCItemInfo = Info<TOCItemType>;

type TOCApi = ReturnType<typeof usePrimitive<typeof toc>>["api"];

const TOCContext = createContext<TOCItemType[]>([]);
const TOCApiContext = createContext<TOCApi | null>(null);

const parts = createParts(toc, {
  scrollArea: "div",
  list: "div",
  item: "a",
  track: "div",
});

export const TOCList = parts.List;
export const TOCTrack = parts.Track;

export function useTOCItems(): TOCItemType[] {
  return use(TOCContext);
}

export interface TOCProviderProps extends Pick<TOCOptions, "single"> {
  toc: TOCItemType[];
  children?: ReactNode;
}

export function TOCProvider({
  toc: items,
  single,
  children,
}: TOCProviderProps) {
  const handle = usePrimitive(toc, { items, single });

  return (
    <TOCContext value={items}>
      {usePart(
        handle,
        "root",
        {},
        {
          children,
          render: (props) => (
            <TOCApiContext value={handle.api}>{props.children}</TOCApiContext>
          ),
        },
        "div",
      )}
    </TOCContext>
  );
}

function useTOCApi(): TOCApi {
  const api = use(TOCApiContext);
  if (!api) throw new Error("Component must be used under <TOCProvider />.");
  return api;
}

const NO_ITEMS: Info[] = [];

/** subscribe to a value of the heading states, it must be stable between updates */
export function useTOCSelector<T>(
  select: (items: TOCItemInfo[]) => T,
  isEqual: (a: T, b: T) => boolean = Object.is,
): T {
  const api = useTOCApi();
  const cache = useRef<{ items: Info[]; value: T } | null>(null);
  const read = () => {
    const items = api.infos();
    const prev = cache.current;
    if (prev && prev.items === items) return prev.value;
    const next = select(items as TOCItemInfo[]);
    const value = prev && isEqual(prev.value, next) ? prev.value : next;
    cache.current = { items, value };
    return value;
  };
  return useSyncExternalStore(api.subscribe, read, () => {
    const prev = cache.current;
    if (prev) return prev.value;
    const value = select(NO_ITEMS as TOCItemInfo[]);
    cache.current = { items: NO_ITEMS, value };
    return value;
  });
}

const selectItems = (items: TOCItemInfo[]) => items;
const selectActiveId = (items: TOCItemInfo[]) =>
  items.find((item) => item.active)?.id;
const selectActiveIds = (items: TOCItemInfo[]) =>
  items.filter((item) => item.active).map((item) => item.id);

export function useItems(): TOCItemInfo[] {
  return useTOCSelector(selectItems);
}

/** the id of the top-most active heading */
export function useActiveAnchor(): string | undefined {
  return useTOCSelector(selectActiveId);
}

/** the ids of every active heading */
export function useActiveAnchors(): string[] {
  return useTOCSelector(selectActiveIds, (a, b) => a.join() === b.join());
}

export type TOCItemProps = Omit<PartProps<"a", { active: boolean }>, "href"> & {
  href: string;
  /** scroll the item into view of the TOC when it becomes active */
  autoScroll?: boolean;
};

export function TOCItem({ href, autoScroll, ...props }: TOCItemProps) {
  return <parts.Item value={href} autoScroll={autoScroll} {...props} />;
}

export function TOCScrollArea({ className, ...props }: PartProps<"div">) {
  return (
    <parts.ScrollArea
      className={(state) =>
        cn(
          "relative min-h-0 text-sm overflow-x-clip overflow-y-auto overscroll-contain [scrollbar-width:none] mask-[linear-gradient(to_bottom,transparent,white_16px,white_calc(100%-16px),transparent)] py-3",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
}
