import type { JSX } from "@solidjs/web";

import { For, omit, Show } from "solid-js";

import { usePathname } from "@/framework";
import { isLinkItemActive, type LinkItemType } from "@/layouts/shared";

import type * as Base from "./base";

type InternalComponents = Pick<
  typeof Base,
  | "SidebarFolder"
  | "SidebarFolderLink"
  | "SidebarFolderContent"
  | "SidebarFolderTrigger"
  | "SidebarItem"
>;

export function createLinkItemRenderer({
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
}: InternalComponents) {
  return function SidebarLinkItem(
    props: Omit<JSX.HTMLAttributes<HTMLElement>, "ref"> & {
      ref?: (element: HTMLElement) => void;
      item: Exclude<LinkItemType, { type: "icon" }>;
    },
  ): JSX.Element {
    const pathname = usePathname();
    const rest = omit(props, "item");
    return (
      <Show when={props.item} keyed>
        {(item) => {
          if (item.type === "custom")
            return <div {...rest}>{item.children}</div>;
          if (item.type === "menu")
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
