import type { ComponentProps, JSX } from "@solidjs/web";
import type { I18nConfig } from "fumadocs-core/i18n";
import type {
  Folder as PageTreeFolder,
  Root as PageTreeRoot,
  Node as PageTreeNode,
} from "fumadocs-core/page-tree";
import type { Component } from "solid-js";

import { findPath } from "fumadocs-core/page-tree";
import { createMemo } from "solid-js";

import { solidNode } from "@/utils/solid-node";
import { isActive, normalize } from "@/utils/urls";

import type { BaseSlots } from "./client";
import type {
  FullSearchTriggerProps,
  SearchTriggerProps,
} from "./slots/search-trigger";
import type { ThemeSwitchProps } from "./slots/theme-switch";

interface NavOptions {
  enabled?: boolean;
  children?: JSX.Element;
  title?: JSX.Element | Component<ComponentProps<"a">>;

  /**
   * Redirect url of title
   * @default '/'
   */
  url?: string;

  /**
   * Use transparent background
   *
   * @default none
   */
  transparentMode?: "always" | "top" | "none";

  /**
   * @deprecated use `slots.header` instead.
   */
  component?: JSX.Element;
}

interface BaseLayoutProps {
  /**
   * GitHub url
   */
  githubUrl?: string;
  links?: LinkItemType[];
  /**
   * navigation config
   */
  nav?: NavOptions;
  slots?: Partial<BaseSlots>;
  children?: JSX.Element;
  themeSwitch?: ThemeSwitchOptions;
  searchToggle?: SearchToggleOptions;

  /**
   * @deprecated this is now optional for i18n setups, you can still customize language switch from `slots`.
   */
  i18n?: boolean | I18nConfig;
}

interface SearchToggleOptions {
  enabled?: boolean;
  sm?: SearchTriggerProps;
  full?: FullSearchTriggerProps;
  /** @deprecated use `slots.searchTrigger` instead */
  components?: {
    sm?: JSX.Element;
    lg?: JSX.Element;
  };
}

interface ThemeSwitchOptions extends ThemeSwitchProps {
  enabled?: boolean;
  /** @deprecated use `slots.themeSwitch` instead */
  component?: JSX.Element;
}

interface AIChatOptions {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * The chat panel, placed beside the page on wide viewports, and floating over it on smaller ones.
   */
  panel?: JSX.Element;
  /**
   * Render a floating Ask AI button, for layouts without one of their own (Docs and Notebook)
   *
   * @default false
   */
  trigger?: boolean;
}

interface LayoutTab {
  /**
   * Redirect URL of the folder, usually the index page
   */
  url: string;
  icon?: JSX.Element;
  title: JSX.Element;
  description?: JSX.Element;
  unlisted?: boolean;
  props?: ComponentProps<"a">;

  /**
   * bind to a page tree node.
   */
  $folder?: PageTreeFolder;

  /**
   * Detect from a list of urls (when not bound to page tree).
   */
  urls?: Set<string>;
}

interface GetLayoutTabsOptions {
  transform?: (option: LayoutTab, node: PageTreeFolder) => LayoutTab | null;
}

const defaultTransform: GetLayoutTabsOptions["transform"] = (option, node) => {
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

function isPage(node: PageTreeNode): boolean {
  return node.type === "page";
}

/** The url of a root folder's tab: its index, or else the first page inside it. */
function tabUrl(folder: PageTreeRoot | PageTreeFolder): string | undefined {
  const page =
    ("index" in folder ? folder.index : undefined) ??
    folder.children.find(isPage) ??
    // a folder of folders, like `(framework)/[framework]`
    findPath(folder.children, isPage)?.at(-1);
  return page?.type === "page" && page.url !== "" ? page.url : undefined;
}

/** Lists a tab for each root folder with pages. Tabs of the fallback tree are unlisted. */
function getLayoutTabs(
  tree: PageTreeRoot,
  { transform = defaultTransform }: GetLayoutTabsOptions = {},
): LayoutTab[] {
  function tabOf(node: PageTreeFolder, unlisted?: boolean): LayoutTab[] {
    const url = tabUrl(node);
    if (url === undefined) {
      return [];
    }
    const option: LayoutTab = {
      title: solidNode(node.name),
      icon: solidNode(node.icon),
      description: solidNode(node.description),
      url,
      unlisted,
      $folder: node,
    };
    const mapped = transform ? transform(option, node) : option;
    return mapped ? [mapped] : [];
  }

  function scan(
    node: PageTreeRoot | PageTreeFolder,
    unlisted?: boolean,
  ): LayoutTab[] {
    const own =
      "root" in node && Boolean(node.root) ? tabOf(node, unlisted) : [];
    const inside = node.children.flatMap((child) =>
      child.type === "folder" ? scan(child, unlisted) : [],
    );
    return [...own, ...inside];
  }

  return [...scan(tree), ...(tree.fallback ? scan(tree.fallback, true) : [])];
}

/** Whether the current page belongs to a tab. */
function isLayoutTabActive(
  tab: LayoutTab,
  path: PageTreeNode[],
  pathname: string,
): boolean {
  if (tab.$folder) {
    const folder = tab.$folder;
    return path.some(
      (node) =>
        node.type === "folder" && (node.$id === folder.$id || node === folder),
    );
  }

  if (tab.urls) {
    return tab.urls.has(normalize(pathname));
  }

  return isActive(tab.url, pathname, true);
}

interface Filterable {
  /**
   * Restrict where the item is displayed
   *
   * @default 'all'
   */
  on?: "menu" | "nav" | "all";
}

interface WithHref {
  url: string;
  /**
   * When the item is marked as active
   *
   * @default 'url'
   */
  active?: "url" | "nested-url" | "none";
  external?: boolean;
}

interface MainItemType extends WithHref, Filterable {
  type?: "main";
  icon?: JSX.Element;
  text: JSX.Element;
  description?: JSX.Element;
}

interface IconItemType extends WithHref, Filterable {
  type: "icon";
  /**
   * `aria-label` of icon button
   */
  label?: string;
  icon: JSX.Element;
  text: JSX.Element;
  /**
   * @default true
   */
  secondary?: boolean;
}

interface ButtonItemType extends WithHref, Filterable {
  type: "button";
  icon?: JSX.Element;
  text: JSX.Element;
  /**
   * @default false
   */
  secondary?: boolean;
}

interface MenuItemType extends Partial<WithHref>, Filterable {
  type: "menu";
  icon?: JSX.Element;
  text: JSX.Element;

  items: (
    | (MainItemType & {
        /**
         * Options when displayed on navigation menu
         */
        menu?: ComponentProps<"a"> & {
          banner?: JSX.Element;
        };
      })
    | CustomItemType
  )[];

  /**
   * @default false
   */
  secondary?: boolean;
}

interface CustomItemType extends Filterable {
  type: "custom";
  /**
   * @default false
   */
  secondary?: boolean;
  children: JSX.Element;
}

type LinkItemType =
  | MainItemType
  | IconItemType
  | ButtonItemType
  | MenuItemType
  | CustomItemType;

/**
 * Get link items with shortcuts
 */
function resolveLinkItems({
  links = [],
  githubUrl,
}: Pick<BaseLayoutProps, "links" | "githubUrl">): LinkItemType[] {
  const result = [...links];

  if (githubUrl !== undefined && githubUrl !== "") {
    result.push({
      type: "icon",
      url: githubUrl,
      text: "Github",
      label: "GitHub",
      get icon() {
        return (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
        );
      },
      external: true,
    });
  }

  return result;
}

interface GroupedLinkItems {
  all: LinkItemType[];
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
}

/**
 * Sorts the links of a layout into those for its navbar and those for its
 * menu.
 */
function useLinkItems(
  props: Pick<BaseLayoutProps, "links" | "githubUrl">,
): GroupedLinkItems {
  const groups = createMemo(() => {
    const all = resolveLinkItems(props);
    const navItems = all.filter((item) => item.on !== "menu");
    const menuItems = all.filter((item) => item.on !== "nav");
    return { navItems, menuItems, all };
  });

  return {
    get navItems() {
      return groups().navItems;
    },
    get menuItems() {
      return groups().menuItems;
    },
    get all() {
      return groups().all;
    },
  };
}

export type {
  NavOptions,
  BaseLayoutProps,
  AIChatOptions,
  LayoutTab,
  GetLayoutTabsOptions,
  MainItemType,
  IconItemType,
  ButtonItemType,
  MenuItemType,
  CustomItemType,
  LinkItemType,
  GroupedLinkItems,
};
export { getLayoutTabs, isLayoutTabActive, resolveLinkItems, useLinkItems };
export {
  type BaseSlots,
  type BaseSlotsProps,
  baseSlots,
  isLinkItemActive,
  LinkItem,
} from "./client";
