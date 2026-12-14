import type { JSX } from "@solidjs/web";

import {
  createDialogController,
  type DialogController,
} from "@ui-sdk/solid/dialog";
import {
  type Component,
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

const SearchContext = createContext<SearchContextType | null>(null);

export function useSearchContext(): SearchContextType {
  return (
    useContext(SearchContext) ?? {
      enabled: false,
      open: false,
      hotKey: [],
      setOpenSearch: () => undefined,
      dialogController: createDialogController(),
    }
  );
}

function createDefaultHotKeys(): HotKey[] {
  const [modifier, setModifier] = createSignal("⌘");
  onSettled(() => {
    if (/Windows|Linux/i.test(navigator.userAgent)) setModifier("Ctrl");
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

export function SearchProvider<
  DialogProps extends SharedProps = DefaultSearchDialogProps,
>(props: SearchProviderProps<DialogProps>) {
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
    setOpenSearch: setIsOpen,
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
      <Loading fallback={null}>
        <SearchDialog
          open={isOpen()}
          onOpenChange={setIsOpen}
          links={props.links}
          dialogController={dialogController}
          {...props.options}
        />
      </Loading>
      {props.children}
    </SearchContext>
  );
}

export function SearchOnly(props: { children: JSX.Element }) {
  const search = useSearchContext();

  return <Show when={search.enabled}>{props.children}</Show>;
}
