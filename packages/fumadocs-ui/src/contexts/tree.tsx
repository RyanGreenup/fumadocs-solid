import type { JSX } from "@solidjs/web";
import type {
  Root as PageTreeRoot,
  Folder as PageTreeFolder,
  Node as PageTreeNode,
  Item as PageTreeItem,
} from "fumadocs-core/page-tree";
import type { Accessor } from "solid-js";

import { findProjection } from "fumadocs-core/page-tree";
import { createContext, createMemo, merge, useContext } from "solid-js";

import type { LayoutTab } from "@/layouts/shared";

import { searchPath } from "@/breadcrumb";
import { usePathname } from "@/framework";

type MakeRequired<O, K extends keyof O> = Omit<O, K> & Pick<Required<O>, K>;

interface TreeContextType {
  root: MakeRequired<PageTreeRoot | PageTreeFolder, "$id">;
  full: PageTreeRoot;
}

const TreeContext = createContext<TreeContextType | false>(false);
const PathContext = createContext<Accessor<PageTreeNode[]>>(() => []);

/** Provides the page tree, and the path through it to the current page. */
function TreeContextProvider(props: {
  tree: PageTreeRoot;
  children: JSX.Element;
}): JSX.Element {
  let nextId = 0;
  const pathname = usePathname();

  const path = createMemo(() => {
    const { tree } = props;
    const url = pathname();
    return (
      searchPath(tree.children, url) ??
      (tree.fallback && searchPath(tree.fallback.children, url)) ??
      []
    );
  });
  const root = createMemo(() => {
    const node = path().findLast((item) => isRootFolder(item)) ?? props.tree;
    let id = node.$id;
    if (id === undefined) {
      id = String(nextId);
      nextId += 1;
    }
    // Keep the node's identity: caches are keyed by it.
    return Object.assign(node, { $id: id });
  });
  const context: TreeContextType = {
    get root() {
      return root();
    },
    get full() {
      return props.tree;
    },
  };

  return (
    <TreeContext value={context}>
      <PathContext value={path}>{props.children}</PathContext>
    </TreeContext>
  );
}

/** Reads the nodes leading to the current page, outermost first. */
function useTreePath(): PageTreeNode[] {
  return useContext(PathContext)();
}

/** Reads the page tree and the root folder of the current page. */
function useTreeContext(): TreeContextType {
  const ctx = useContext(TreeContext);

  if (ctx === false) {
    throw new Error("You must wrap this component under <DocsLayout />");
  }
  return ctx;
}

interface TabsGroup {
  /** the root folder on the current page's path, undefined for tabs not bound to the page tree */
  active?: PageTreeFolder;
  options: LayoutTab[];
}

/** What a tab is matched against: the active root folder and the current page. */
interface TabsTarget {
  active: PageTreeFolder;
  page: PageTreeItem | undefined;
  tabs: LayoutTab[];
}

/** The tab of a root folder, linking to the projection of the current page when possible. */
function tabsOfFolder(
  node: PageTreeFolder,
  { active, page, tabs }: TabsTarget,
): LayoutTab[] {
  const tab = tabs.find(
    ({ $folder }) =>
      $folder === node || (node.$id !== undefined && $folder?.$id === node.$id),
  );
  if (!tab) {
    return [];
  }
  const projection = page && findProjection(active, node, page);
  if (!projection) {
    return [tab];
  }
  const projected = merge(tab, { url: projection.url });
  return [projected];
}

function isRootFolder(node: PageTreeNode): node is PageTreeFolder {
  return node.type === "folder" && Boolean(node.root);
}

/** Collects the tabs of root folders with the same type as the active one within a scope. */
function collectTabs(scope: PageTreeNode[], target: TabsTarget): LayoutTab[] {
  return scope.flatMap((node) => {
    if (node.type !== "folder") {
      return [];
    }
    if (node.root === target.active.root) {
      return tabsOfFolder(node, target);
    }
    // any other root folder starts a new scope
    const isScope = Boolean(node.root);
    return isScope ? [] : collectTabs(node.children, target);
  });
}

/**
 * Group tabs by the root folders on the current page's path (outermost first): each tab is
 * matched to its root folder, linking to the projection of current page when possible.
 *
 * Tabs not bound to the page tree are appended to the group of `root: true` folders.
 */
function useTabsGroups(tabs: LayoutTab[]): TabsGroup[] {
  const tree = useTreeContext().full;
  const path = useTreePath();
  const out: TabsGroup[] = [];
  const last = path.at(-1);
  const page = last?.type === "page" ? last : undefined;
  const roots = path.filter((node) => isRootFolder(node));
  // The fallback tree shares the same scope as the main tree.
  let scope = tree.fallback
    ? [...tree.children, ...tree.fallback.children]
    : tree.children;

  for (const active of roots) {
    const options = collectTabs(scope, { active, page, tabs });
    if (options.length > 0) {
      out.push({ active, options });
    }
    scope = active.children;
  }

  const custom = tabs.filter((tab) => !tab.$folder);
  if (custom.length > 0) {
    const group = out.findLast(({ active }) => active?.root === true);
    if (group) {
      group.options.push(...custom);
    } else {
      out.push({ options: custom });
    }
  }

  return out;
}

export type { TabsGroup };
export { TreeContextProvider, useTreePath, useTreeContext, useTabsGroups };
