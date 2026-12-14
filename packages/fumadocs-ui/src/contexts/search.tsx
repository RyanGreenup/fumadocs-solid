"use client";
import {
  createDialogController,
  type DialogController,
} from "@ui-sdk/react/dialog";
import {
  type ComponentType,
  createContext,
  lazy,
  type ReactNode,
  Suspense,
  use,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import type { DefaultSearchDialogProps } from "@/components/dialog/search-default";

import { useHotKey } from "@/utils/hotkey";

interface HotKey {
  display: ReactNode;

  /**
   * Key code or a function determining whether the key is pressed.
   */
  key: string | ((e: KeyboardEvent) => boolean);
}

/** built-in ui-sdk dialog controller, connects the triggers to the dialog */
const dialogController = createDialogController();

export interface SharedProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dialogController: DialogController;
}

export type SearchLink = [name: string, href: string];

export interface TagItem {
  name: string;
  value: string;
}

export interface SearchProviderProps<
  DialogProps extends SharedProps = DefaultSearchDialogProps,
> {
  /**
   * Preload search dialog before opening it
   *
   * @defaultValue `true`
   * @deprecated Ignored, the dialog is always preloaded
   */
  preload?: boolean;

  /**
   * Custom links to be displayed if search is empty
   */
  links?: SearchLink[];

  /**
   * Hotkeys for triggering search dialog
   *
   * @defaultValue Meta/Ctrl + K
   */
  hotKey?: HotKey[];

  /**
   * Replace default search dialog, allowing you to use other solutions such as Algolia Search
   *
   * It receives the `open` and `onOpenChange` prop, can be lazy loaded with `React.lazy()`
   */
  SearchDialog?: ComponentType<DialogProps>;

  /**
   * Additional props to the dialog
   */
  options?: Partial<DialogProps>;

  children?: ReactNode;
}

interface SearchContextType {
  enabled: boolean;
  open: boolean;
  hotKey: HotKey[];
  setOpenSearch: (value: boolean) => void;
  dialogController: DialogController;
}

const SearchContext = createContext<SearchContextType>({
  enabled: false,
  open: false,
  hotKey: [],
  setOpenSearch: () => undefined,
  dialogController,
});

export function useSearchContext(): SearchContextType {
  return use(SearchContext);
}

const noop = () => () => {};

function MetaOrControl() {
  // `false` on the server and during hydration
  const isClient = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  return isClient && /Windows|Linux/i.test(navigator.userAgent) ? "Ctrl" : "⌘";
}

const DEFAULT_HOT_KEYS: HotKey[] = [
  {
    key: (e) => e.metaKey || e.ctrlKey,
    display: <MetaOrControl />,
  },
  {
    key: "k",
    display: "K",
  },
];

const DefaultSearchDialog = lazy(
  () => import("@/components/dialog/search-default"),
);

export function SearchProvider<
  DialogProps extends SharedProps = DefaultSearchDialogProps,
>({
  SearchDialog = DefaultSearchDialog,
  children,
  options,
  hotKey = DEFAULT_HOT_KEYS,
  links,
}: SearchProviderProps<DialogProps>) {
  const [isOpen, setIsOpen] = useState(false);
  useHotKey((e) => {
    if (
      hotKey.every((v) =>
        typeof v.key === "string" ? e.key === v.key : v.key(e),
      )
    ) {
      setIsOpen((open) => !open);
      e.preventDefault();
    }
  });

  return (
    <SearchContext
      value={useMemo(
        () => ({
          enabled: true,
          open: isOpen,
          hotKey,
          dialogController,
          setOpenSearch: setIsOpen,
        }),
        [isOpen, hotKey],
      )}
    >
      <Suspense fallback={null}>
        {/* @ts-expect-error -- assume all required props are filled */}
        <SearchDialog
          open={isOpen}
          onOpenChange={setIsOpen}
          links={links}
          dialogController={dialogController}
          {...options}
        />
      </Suspense>

      {children}
    </SearchContext>
  );
}

/**
 * Show children only when search is enabled via React Context
 */
export function SearchOnly({ children }: { children: ReactNode }) {
  const search = useSearchContext();

  if (search.enabled) return children;
}
