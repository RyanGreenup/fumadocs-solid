import type { ComponentProps, JSX } from "@solidjs/web";
import type { Component } from "solid-js";

import { dynamic } from "@solidjs/web";
import { createMemo, For, omit } from "solid-js";

import type { SidebarFolderContent as BaseSidebarFolderContent } from "@/components/sidebar/base";
import type { SidebarPageTreeComponents } from "@/components/sidebar/page-tree";

import { SidebarViewport } from "@/components/sidebar/base";
import { createLinkItemRenderer } from "@/components/sidebar/link-item";
import { createPageTreeRenderer } from "@/components/sidebar/page-tree";
import { cn } from "@/utils/cn";

import { useNotebookLayout } from "./context";
import { FolderContent, sidebarItems } from "./slots/sidebar-items";

type SectionContent = JSX.Element | Component<ComponentProps<"div">>;

function SidebarFolderContent(
  props: ComponentProps<typeof BaseSidebarFolderContent>,
): JSX.Element {
  return (
    <FolderContent
      {...props}
      class={(state) =>
        cn(
          "flex flex-col gap-0.5 pt-0.5",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

const components = { ...sidebarItems, SidebarFolderContent };
const SidebarPageTree = createPageTreeRenderer(components);
const SidebarLinkItem = createLinkItemRenderer(components);

/** A caller's banner or footer: a component that replaces the section, or content for its end. */
function SidebarSection(
  props: Omit<ComponentProps<"div">, "content"> & { content: SectionContent },
): JSX.Element {
  const rest = omit(props, "content", "children");
  const Root = dynamic(() =>
    typeof props.content === "function" ? props.content : "div",
  );
  return (
    <Root {...rest}>
      {props.children}
      {typeof props.content !== "function" && props.content}
    </Root>
  );
}

/** The section above the page tree. */
function SidebarBanner(props: {
  content: SectionContent;
  children: JSX.Element;
}): JSX.Element {
  return (
    <SidebarSection
      content={props.content}
      class={
        typeof props.content === "function"
          ? undefined
          : "flex flex-col gap-3 p-4 pb-2 empty:hidden"
      }
    >
      {props.children}
    </SidebarSection>
  );
}

/** The links of the layout above the page tree. */
function SidebarLinks(props: {
  components?: Partial<SidebarPageTreeComponents>;
}): JSX.Element {
  const layout = useNotebookLayout();
  const links = createMemo(() =>
    layout.menuItems.filter((item) => item.type !== "icon"),
  );
  return (
    <SidebarViewport>
      <For each={links()}>
        {(item, i) => (
          <SidebarLinkItem
            item={item}
            class={cn("lg:hidden", i() === links().length - 1 && "mb-4")}
          />
        )}
      </For>
      <SidebarPageTree {...props.components} />
    </SidebarViewport>
  );
}

export { SidebarBanner, SidebarLinks, SidebarSection };
