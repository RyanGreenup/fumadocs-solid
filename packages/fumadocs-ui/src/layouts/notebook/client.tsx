import type { JSX } from "@solidjs/web";

import { dynamic } from "@solidjs/web";
import { Show } from "solid-js";

import { TreeContextProvider } from "@/contexts/tree";

import type { LayoutBodyProps } from "./layout-state";

import { SkipToContent, LayoutAIChat, AIChatTrigger } from "../shared/client";
import { LayoutContext } from "./context";
import { useLayoutState } from "./layout-state";

/** The notebook layout, once its tabs are known. */
function LayoutBody(props: LayoutBodyProps): JSX.Element {
  const layout = useLayoutState(props);
  const { slots } = layout;
  const Provider = dynamic(() => slots.sidebar.provider);
  const Root = dynamic(() => slots.sidebar.root);
  const LayoutContainer = dynamic(() => slots.container);
  const LayoutHeader = dynamic(() => slots.header);

  return (
    <TreeContextProvider tree={props.tree}>
      <LayoutContext value={layout}>
        <Provider
          defaultOpenLevel={props.sidebar?.defaultOpenLevel}
          prefetch={props.sidebar?.prefetch}
          collapsible={props.sidebar?.collapsible}
        >
          <LayoutContainer {...props.containerProps}>
            <SkipToContent />
            <Show when={props.nav?.enabled !== false}>
              <LayoutHeader />
            </Show>
            <Root {...layout.props.sidebar} />
            {props.children}
            <LayoutAIChat
              chat={props.aiChat}
              class="[grid-area:toc] justify-self-end xl:sticky xl:max-w-full xl:top-(--fd-docs-row-3) xl:h-[calc(var(--fd-docs-height)-var(--fd-docs-row-3))] xl:border-s"
            />
            <Show
              when={props.aiChat?.trigger === true ? props.aiChat : undefined}
            >
              {(chat) => <AIChatTrigger {...chat()} />}
            </Show>
          </LayoutContainer>
        </Provider>
      </LayoutContext>
    </TreeContextProvider>
  );
}

export { LayoutBody };
export { useNotebookLayout } from "./context";
export type { DocsSlots } from "./layout-state";
