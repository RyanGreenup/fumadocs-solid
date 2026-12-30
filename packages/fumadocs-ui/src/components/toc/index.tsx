import type { JSX } from "@solidjs/web";
import type { PartProps } from "@ui-sdk/solid/primitive";
import type { TOCItemType } from "fumadocs-core/toc";
import type { Accessor } from "solid-js";

import { createParts, usePart, usePrimitive } from "@ui-sdk/solid/primitive";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  omit,
  useContext,
} from "solid-js";

import { cn } from "@/utils/cn";

import type { TOCItemInfo as Info, TOCOptions } from "./toc";

import { toc } from "./toc";

type TOCItemInfo = Info<TOCItemType>;

type Selector<T> = (items: TOCItemInfo[]) => T;
const TOCContext = createContext<{
  items: TOCItemType[];
  infos: Accessor<TOCItemInfo[]>;
}>();

const parts = createParts(toc, {
  scrollArea: "div",
  list: "div",
  item: "a",
  track: "div",
});

const TOCList = parts.List;
const TOCTrack = parts.Track;

/** Reads the items of the table of contents. */
function useTOCItems(): TOCItemType[] {
  return useContext(TOCContext).items;
}

interface TOCProviderProps extends Pick<TOCOptions, "single"> {
  toc: TOCItemType[];
  children?: JSX.Element;
}

/** Tracks which headings are in view for the table of contents inside it. */
function TOCProvider(props: TOCProviderProps): JSX.Element {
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
  };

  // The primitive returns the items it was given, without their full type.
  const originals = new WeakMap<object, TOCItemType>();
  createEffect(
    () => props.toc,
    (items) => {
      for (const item of items) {
        originals.set(item, item);
      }
      const update = (): void => {
        const next = handle.api.infos().flatMap((info) => {
          const original = originals.get(info.original);
          return original ? [{ ...info, original }] : [];
        });
        setInfos(next);
      };
      update();
      return handle.api.subscribe(update);
    },
  );

  return (
    <TOCContext value={context}>
      {usePart(handle, "root", undefined, { render: () => props.children })}
    </TOCContext>
  );
}

/** Read a selection in JSX or a memo. Equal selections retain their identity. */
function useTOCSelector<T>(
  select: Selector<T>,
  isEqual: (a: T, b: T) => boolean = Object.is,
): T {
  const context = useContext(TOCContext);
  if (isEqual === Object.is) {
    return select(context.infos());
  }
  // The memo only changes, and reruns its reader, for a selection that is not equal.
  // oxlint-disable-next-line solid/reactivity -- the caller reads the selection in its own tracking scope
  return createMemo(() => select(context.infos()), { equals: isEqual })();
}

const selectItems = (items: TOCItemInfo[]): TOCItemInfo[] => items;
const selectActiveId = (items: TOCItemInfo[]): string | undefined =>
  items.find((item) => item.active)?.id;
const selectActiveIds = (items: TOCItemInfo[]): string[] =>
  items.filter((item) => item.active).map((item) => item.id);

/** Reads every item with whether its heading is active. */
function useItems(): TOCItemInfo[] {
  return useTOCSelector(selectItems);
}

/** The id of the top-most active heading. */
function useActiveAnchor(): string | undefined {
  return useTOCSelector(selectActiveId);
}

/** The ids of every active heading. */
function useActiveAnchors(): string[] {
  return useTOCSelector(
    selectActiveIds,
    (a, b) => a.length === b.length && a.every((id, i) => id === b[i]),
  );
}

type TOCItemProps = Omit<PartProps<"a", { active: boolean }>, "href"> & {
  href: string;
  /** Scroll the item into view of the TOC when it becomes active. */
  autoScroll?: boolean;
};

/** A link to a heading, marked while the heading is active. */
function TOCItem(props: TOCItemProps): JSX.Element {
  const rest = omit(props, "href");
  return <parts.Item value={props.href} {...rest} />;
}

/** The scrolling area that keeps the active item in view. */
function TOCScrollArea(props: PartProps<"div">): JSX.Element {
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

export type { TOCItemInfo, TOCProviderProps, TOCItemProps };
export {
  TOCList,
  TOCTrack,
  useTOCItems,
  TOCProvider,
  useTOCSelector,
  useItems,
  useActiveAnchor,
  useActiveAnchors,
  TOCItem,
  TOCScrollArea,
};
