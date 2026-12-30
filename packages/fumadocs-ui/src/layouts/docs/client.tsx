import type { JSX } from "@solidjs/web";

import { createMemo, dynamicComponent, omit, Show } from "solid-js";

import { TreeContextProvider } from "@/contexts/tree";

import type { LayoutBodyProps } from "./layout-state";

import { SkipToContent, LayoutAIChat, AIChatTrigger } from "../shared/client";
import { LayoutContext } from "./context";
import { DocsKeyboard } from "./keyboard";
import { useLayoutState } from "./layout-state";
import { LayoutTabs } from "./layout-tabs";

/** The docs layout, once its tabs are known. */
function LayoutBody(props: LayoutBodyProps): JSX.Element {
  const sidebarEnabled = createMemo(() => props.sidebar?.enabled !== false);
  const context = useLayoutState(props);
  const { slots } = context;
  const Provider = dynamicComponent(() => slots.sidebar.provider);
  const Layout = dynamicComponent(() => slots.container);
  const Nav = dynamicComponent(
    () => props.nav?.enabled !== false && slots.header,
  );
  const SidebarRoot = dynamicComponent(() => slots.sidebar.root);

  const sidebarProps = createMemo(
    () =>
      omit(
        props.sidebar ?? {},
        "enabled",
        "defaultOpenLevel",
        "prefetch",
        "component",
      ),
    { lazy: true },
  );
  return (
    <TreeContextProvider tree={props.tree}>
      <LayoutContext value={context}>
        <Provider
          defaultOpenLevel={props.sidebar?.defaultOpenLevel}
          prefetch={props.sidebar?.prefetch}
          collapsible={sidebarEnabled() && props.sidebar?.collapsible}
        >
          <Layout {...props.containerProps}>
            <SkipToContent />
            <Show when={props.keyboard !== false}>
              <DocsKeyboard />
            </Show>
            <Nav />
            <Show when={sidebarEnabled()}>
              {props.sidebar?.component ?? <SidebarRoot {...sidebarProps()} />}
            </Show>
            <Show when={props.tabMode === "top" && props.tabs.length > 0}>
              <LayoutTabs
                tabs={props.tabs}
                class="z-10 bg-fd-background border-b px-6 pt-3 xl:px-8 max-md:hidden"
              />
            </Show>
            {props.children}
            <LayoutAIChat
              chat={props.aiChat}
              class="[grid-area:toc] justify-self-end xl:sticky xl:top-(--fd-docs-row-1) xl:h-[calc(var(--fd-docs-height)-var(--fd-docs-row-1))] xl:border-s"
            />
            <Show
              when={props.aiChat?.trigger === true ? props.aiChat : undefined}
            >
              {(chat) => <AIChatTrigger {...chat()} />}
            </Show>
          </Layout>
        </Provider>
      </LayoutContext>
    </TreeContextProvider>
  );
}

export { LayoutBody };
export { useIsDocsLayout, useDocsLayout } from "./context";
export type { DocsSlots } from "./layout-state";
