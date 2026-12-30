import type { JSX } from "@solidjs/web";
import type { DialogController } from "@ui-sdk/solid/dialog";
import type { Component } from "solid-js";

import { createDialogController } from "@ui-sdk/solid/dialog";
import {
  createContext,
  createSignal,
  dynamicComponent,
  lazy,
  Loading,
  onSettled,
  Show,
  useContext,
} from "solid-js";

import type { DefaultSearchDialogProps } from "@/components/dialog/search-default";

import { useHotKey } from "@/utils/hotkey";

interface HotKey {
  display: JSX.Element;

  /**
   * Key code or a function determining whether the key is pressed.
   */
  key: string | ((e: KeyboardEvent) => boolean);
}

interface SharedProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dialogController: DialogController;
}

type SearchLink = [name: string, href: string];

interface TagItem {
  name: string;
  value: string;
}

interface SearchProviderProps<
  DialogProps extends SharedProps = DefaultSearchDialogProps,
> {
  /**
   * Preload search dialog before opening it
   *
   * @default `true`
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
   * @default Meta/Ctrl + K
   */
  hotKey?: HotKey[];

  /**
   * Replace default search dialog, allowing you to use other solutions such as Algolia Search
   *
   * It receives `open` and `onOpenChange` and can be loaded with `lazy()`.
   */
  SearchDialog?: Component<DialogProps>;

  /**
   * Additional props to the dialog
   */
  options?: Partial<DialogProps>;

  children?: JSX.Element;
}

interface SearchContextType {
  enabled: boolean;
  open: boolean;
  hotKey: HotKey[];
  setOpenSearch: (value: boolean) => void;
  dialogController: DialogController;
}

const SearchContext = createContext<SearchContextType | false>(false);

/** Reads the search dialog state. Search is disabled without a provider. */
function useSearchContext(): SearchContextType {
  const context = useContext(SearchContext);
  if (context !== false) {
    return context;
  }
  return {
    enabled: false,
    open: false,
    hotKey: [],
    setOpenSearch() {
      // Without a provider there is no dialog to open.
    },
    dialogController: createDialogController(),
  };
}

function createDefaultHotKeys(): HotKey[] {
  const [modifier, setModifier] = createSignal("⌘");
  onSettled(() => {
    if (/Windows|Linux/iu.test(navigator.userAgent)) {
      setModifier("Ctrl");
    }
  });
  return [
    {
      key: (e) => e.metaKey || e.ctrlKey,
      get display() {
        return modifier();
      },
    },
    { key: "k", display: "K" },
  ];
}

const DefaultSearchDialog = lazy(
  () => import("@/components/dialog/search-default"),
);

/** Provides the search dialog and the hotkey that toggles it. */
function SearchProvider<
  DialogProps extends SharedProps = DefaultSearchDialogProps,
>(props: SearchProviderProps<DialogProps>): JSX.Element {
  const [isOpen, setIsOpen] = createSignal(false);
  const defaultHotKeys = createDefaultHotKeys();
  const dialogController = createDialogController();
  const SearchDialog = dynamicComponent(
    () => props.SearchDialog ?? DefaultSearchDialog,
  );
  const context: SearchContextType = {
    enabled: true,
    get open() {
      return isOpen();
    },
    get hotKey() {
      return props.hotKey ?? defaultHotKeys;
    },
    setOpenSearch: (value) => {
      setIsOpen(value);
    },
    dialogController,
  };

  useHotKey((e) => {
    if (
      context.hotKey.length > 0 &&
      context.hotKey.every((v) =>
        typeof v.key === "string" ? e.key === v.key : v.key(e),
      )
    ) {
      setIsOpen((open) => !open);
      e.preventDefault();
    }
  });

  return (
    <SearchContext value={context}>
      <Loading fallback={false}>
        <SearchDialog
          open={isOpen()}
          onOpenChange={(value) => {
            setIsOpen(value);
          }}
          links={props.links}
          dialogController={dialogController}
          {...props.options}
        />
      </Loading>
      {props.children}
    </SearchContext>
  );
}

/** Renders its children only when search is enabled. */
function SearchOnly(props: { children: JSX.Element }): JSX.Element {
  const search = useSearchContext();

  return <Show when={search.enabled}>{props.children}</Show>;
}

export type { SharedProps, SearchLink, TagItem, SearchProviderProps };
export { useSearchContext, SearchProvider, SearchOnly };
