import type {
  Folder as PageTreeFolder,
  Root as PageTreeRoot,
} from "fumadocs-core/page-tree";

import type { LayoutTab } from "@/layouts/shared";

import { solidNode } from "@/utils/solid-node";

type SidebarTab = LayoutTab;

interface GetSidebarTabsOptions {
  transform?: (option: SidebarTab, node: PageTreeFolder) => SidebarTab | null;
}

const defaultTransform: GetSidebarTabsOptions["transform"] = (option, node) => {
  if (node.icon === undefined || node.icon === null) {
    return option;
  }

  return {
    ...option,
    get icon() {
      return (
        <div class="size-full [&_svg]:size-full max-md:p-1.5 max-md:rounded-md max-md:border max-md:bg-fd-secondary">
          {solidNode(node.icon)}
        </div>
      );
    },
  };
};

/** The tab of a root folder, unless it has no pages or `transform` drops it. */
function tabOf(
  node: PageTreeFolder,
  unlisted: boolean | undefined,
  transform: GetSidebarTabsOptions["transform"],
): SidebarTab[] {
  const urls = getFolderUrls(node);
  const [url] = urls;
  if (url === undefined) {
    return [];
  }
  const option: SidebarTab = {
    url,
    title: solidNode(node.name),
    icon: solidNode(node.icon),
    unlisted,
    description: solidNode(node.description),
    urls,
  };
  const mapped = transform ? transform(option, node) : option;
  return mapped ? [mapped] : [];
}

/** Lists a tab for each root folder with pages. Tabs of the fallback tree are unlisted. */
function getSidebarTabs(
  tree: PageTreeRoot,
  { transform = defaultTransform }: GetSidebarTabsOptions = {},
): SidebarTab[] {
  function scan(
    node: PageTreeRoot | PageTreeFolder,
    unlisted?: boolean,
  ): SidebarTab[] {
    const own =
      "root" in node && Boolean(node.root)
        ? tabOf(node, unlisted, transform)
        : [];
    const inside = node.children.flatMap((child) =>
      child.type === "folder" ? scan(child, unlisted) : [],
    );
    return [...own, ...inside];
  }

  return [...scan(tree), ...(tree.fallback ? scan(tree.fallback, true) : [])];
}

function getFolderUrls(
  folder: PageTreeFolder,
  output = new Set<string>(),
): Set<string> {
  if (folder.index) {
    output.add(folder.index.url);
  }

  for (const child of folder.children) {
    if (child.type === "page" && child.external !== true) {
      output.add(child.url);
    }
    if (child.type === "folder") {
      getFolderUrls(child, output);
    }
  }

  return output;
}

export type { SidebarTab, GetSidebarTabsOptions };
export { getSidebarTabs };
