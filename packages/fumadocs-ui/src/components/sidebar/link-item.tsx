import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";

import { For, omit, Show } from "solid-js";

import type { LinkItemType } from "@/layouts/shared";

import { usePathname } from "@/framework";
import { isLinkItemActive } from "@/layouts/shared";

import type {
  SidebarFolder as BaseFolder,
  SidebarFolderContent as BaseFolderContent,
  SidebarFolderLink as BaseFolderLink,
  SidebarFolderTrigger as BaseFolderTrigger,
  SidebarItem as BaseItem,
} from "./base";

interface InternalComponents {
  SidebarFolder: typeof BaseFolder;
  SidebarFolderContent: typeof BaseFolderContent;
  SidebarFolderLink: typeof BaseFolderLink;
  SidebarFolderTrigger: typeof BaseFolderTrigger;
  SidebarItem: typeof BaseItem;
}

type LinkItemProps = Omit<JSX.HTMLAttributes<HTMLElement>, "ref"> & {
  ref?: (element: HTMLElement) => void;
  item: Exclude<LinkItemType, { type: "icon" }>;
};

/**
 * Creates the component that renders a navigation link in a layout's sidebar.
 */
export function createLinkItemRenderer({
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
}: InternalComponents): Component<LinkItemProps> {
  return function SidebarLinkItem(props: LinkItemProps): JSX.Element {
    const pathname = usePathname();
    const rest = omit(props, "item");
    return (
      <Show when={props.item} keyed>
        {(item) => {
          if (item.type === "custom") {
            return <div {...rest}>{item.children}</div>;
          }
          if (item.type === "menu") {
            return (
              <SidebarFolder {...rest}>
                <Show
                  when={item.url}
                  fallback={
                    <SidebarFolderTrigger>
                      {item.icon}
                      {item.text}
                    </SidebarFolderTrigger>
                  }
                >
                  {(url) => (
                    <SidebarFolderLink
                      href={url()}
                      active={isLinkItemActive(item, pathname())}
                      external={item.external}
                    >
                      {item.icon}
                      {item.text}
                    </SidebarFolderLink>
                  )}
                </Show>
                <SidebarFolderContent>
                  <For each={item.items}>
                    {(child) => <SidebarLinkItem item={child} />}
                  </For>
                </SidebarFolderContent>
              </SidebarFolder>
            );
          }

          return (
            <SidebarItem
              href={item.url}
              icon={item.icon}
              external={item.external}
              active={isLinkItemActive(item, pathname())}
              {...rest}
            >
              {item.text}
            </SidebarItem>
          );
        }}
      </Show>
    );
  };
}
