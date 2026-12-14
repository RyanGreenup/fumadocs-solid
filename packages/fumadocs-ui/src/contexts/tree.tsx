import type { JSX } from "@solidjs/web";

import * as PageTree from "fumadocs-core/page-tree";
import {
  type Accessor,
  createContext,
  createMemo,
  merge,
  useContext,
} from "solid-js";

import type { LayoutTab } from "@/layouts/shared";

import { searchPath } from "@/breadcrumb";
import { usePathname } from "@/framework";

type MakeRequired<O, K extends keyof O> = Omit<O, K> & Pick<Required<O>, K>;

interface TreeContextType {
  root: MakeRequired<PageTree.Root | PageTree.Folder, "$id">;
  full: PageTree.Root;
}

const TreeContext = createContext<TreeContextType | null>(null);
const PathContext = createContext<Accessor<PageTree.Node[]>>(() => []);

export function TreeContextProvider(props: {
  tree: PageTree.Root;
  children: JSX.Element;
}) {
  let nextId = 0;
  const pathname = usePathname();

  const path = createMemo(() => {
    const tree = props.tree;
    const url = pathname();
    return (
      searchPath(tree.children, url) ??
      (tree.fallback && searchPath(tree.fallback.children, url)) ??
      []
    );
  });
  const root = createMemo(() => {
    const node =
      path().findLast(
        (item): item is PageTree.Folder =>
          item.type === "folder" && !!item.root,
      ) ?? props.tree;
    node.$id ??= String(nextId++);
    return node as TreeContextType["root"];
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

export function useTreePath(): PageTree.Node[] {
  return useContext(PathContext)();
}

export function useTreeContext(): TreeContextType {
  const ctx = useContext(TreeContext);

  if (!ctx)
    throw new Error("You must wrap this component under <DocsLayout />");
  return ctx;
}

export interface TabsGroup {
  /** the root folder on the current page's path, undefined for tabs not bound to the page tree */
  active?: PageTree.Folder;
  options: LayoutTab[];
}

/**
 * Group tabs by the root folders on the current page's path (outermost first): each tab is
 * matched to its root folder, linking to the projection of current page when possible.
 *
 * Tabs not bound to the page tree are appended to the group of `root: true` folders.
 */
export function useTabsGroups(tabs: LayoutTab[]): TabsGroup[] {
  const tree = useTreeContext().full;
  const path = useTreePath();
  const out: TabsGroup[] = [];
  const last = path.at(-1);
  const page = last?.type === "page" ? last : undefined;
  // The fallback tree shares the same scope as the main tree.
  let scope = tree.fallback
    ? [...tree.children, ...tree.fallback.children]
    : tree.children;

  for (const node of path) {
    if (node.type !== "folder" || !node.root) continue;
    const group: TabsGroup = { active: node, options: [] };
    collectTabs(scope, node, page, tabs, group.options);
    if (group.options.length > 0) out.push(group);
    scope = node.children;
  }

  const custom = tabs.filter((tab) => !tab.$folder);
  if (custom.length > 0) {
    const group = out.findLast((group) => group.active?.root === true);
    if (group) group.options.push(...custom);
    else out.push({ options: custom });
  }

  return out;
}

/** collect the tabs of root folders with the same type as `active` within a scope */
function collectTabs(
  scope: PageTree.Node[],
  active: PageTree.Folder,
  page: PageTree.Item | undefined,
  tabs: LayoutTab[],
  out: LayoutTab[],
) {
  for (const node of scope) {
    if (node.type !== "folder") continue;
    if (node.root === active.root) {
      const tab = tabs.find(
        (tab) =>
          tab.$folder === node ||
          (node.$id !== undefined && tab.$folder?.$id === node.$id),
      );
      if (!tab) continue;

      const projection = page && PageTree.findProjection(active, node, page);
      out.push(projection ? merge(tab, { url: projection.url }) : tab);
    } else if (!node.root) {
      // any other root folder starts a new scope
      collectTabs(node.children, active, page, tabs, out);
    }
  }
}
