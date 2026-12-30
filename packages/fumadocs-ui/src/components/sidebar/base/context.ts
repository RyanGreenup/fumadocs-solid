import type { TreeController, TreeItemData } from "@ui-sdk/solid/tree";
import type { Setter } from "solid-js";

import { createContext, useContext } from "solid-js";

import { present } from "@/utils/present";

interface SidebarState {
  open: boolean;
  setOpen: Setter<boolean>;
  collapsed: boolean;
  setCollapsed: Setter<boolean>;
  /** Set to false to keep the drawer open on the next navigation. */
  closeOnRedirect: { current: boolean };
  defaultOpenLevel: number;
  prefetch?: boolean;
  mode: "drawer" | "full";
  /** The value under the remote tree cursor (Alt+h/j/k/l), while it shows. */
  cursor: string | undefined;
  setCursor: Setter<string | undefined>;
  /** The page tree mounted as a ui-sdk Tree, desktop or drawer. */
  tree: SidebarTreeHandle | undefined;
  registerTree: (handle: SidebarTreeHandle) => () => void;
}

interface SidebarTreeHandle {
  controller: TreeController;
  items: () => TreeItemData[];
  expanded: () => string[];
  setExpanded: (expanded: string[]) => void;
  current: () => string | undefined;
}

const SidebarContext = createContext<SidebarState | false>(false);

/** Set by the page tree renderer: its parts render as ui-sdk Tree parts. */
const SidebarTreeContext = createContext<SidebarTreeHandle | false>(false);

interface FolderState {
  open: boolean;
  setOpen: Setter<boolean>;
  depth: number;
  collapsible: boolean;
  /** The folder's value in the sidebar tree, when rendered as one. */
  value?: string;
}

const FolderContext = createContext<FolderState | false>(false);

/** Reads the state of the sidebar. */
function useSidebar(): SidebarState {
  const ctx = useContext(SidebarContext);
  if (ctx === false) {
    throw new Error(
      "Missing SidebarContext, make sure you have wrapped the component in <DocsLayout /> and the context is available.",
    );
  }
  return ctx;
}

/** Reads the folder around a sidebar part, if there is one. */
function useFolder(): FolderState | undefined {
  const folder = useContext(FolderContext);
  return folder === false ? undefined : folder;
}

/** How many folders are around a sidebar part. */
function useFolderDepth(): number {
  return useFolder()?.depth ?? 0;
}

/** The folder around a folder part. */
function useOwnFolder(): FolderState {
  return present(useFolder(), "<SidebarFolder /> around its parts");
}

/** The page tree around a tree part. */
function useTree(): SidebarTreeHandle {
  const tree = useContext(SidebarTreeContext);
  return present(tree === false ? undefined : tree, "sidebar page tree");
}

export type { SidebarTreeHandle, SidebarState, FolderState };
export {
  useFolderDepth,
  SidebarTreeContext,
  useSidebar,
  SidebarContext,
  useTree,
  FolderContext,
  useOwnFolder,
  useFolder,
};
