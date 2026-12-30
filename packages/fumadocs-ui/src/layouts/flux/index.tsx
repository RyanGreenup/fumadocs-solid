import type { JSX, ComponentProps } from "@solidjs/web";
import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";

import { dynamic } from "@solidjs/web";
import { createMemo, omit, Show } from "solid-js";

import type {
  BaseLayoutProps,
  LayoutTab,
  GetLayoutTabsOptions,
} from "@/layouts/shared";

import { TreeContextProvider } from "@/contexts/tree";

import type { NavigationPanelProps } from "./panel";
import type { DocsSlots } from "./slot-types";
import type { SidebarProps, SidebarProviderProps } from "./slots/sidebar";

import { LayoutContext } from "./context";
import { useLayoutState } from "./layout-state";
import { NavigationPanel, PanelTools, PanelLinks } from "./panel";

interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTreeRoot;
  sidebar?: SidebarOptions;
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
  slots?: Partial<DocsSlots>;
  renderNavigationPanel?: (props: NavigationPanelProps) => JSX.Element;

  containerProps?: ComponentProps<"div">;
}

interface SidebarOptions extends SidebarProps, SidebarProviderProps {
  enabled?: boolean;
  /**
   * @deprecated use layout-level `tabs` instead.
   */
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
}

/** A layout with a navigation panel at the bottom that opens the sidebar. */
function DocsLayout(props: DocsLayoutProps): JSX.Element {
  const layout = useLayoutState(props);
  const { slots } = layout;
  const Provider = dynamic(() => slots.sidebar.provider);
  const Root = dynamic(() => slots.sidebar.root);
  const LayoutContainer = dynamic(() => slots.container);
  const Dropdown = dynamic(() => slots.tabDropdown);
  const NavTitle = dynamic(() => slots.navTitle);
  const Panel = dynamic(() => props.renderNavigationPanel ?? NavigationPanel);

  const sidebarProps = createMemo(
    () =>
      omit(
        props.sidebar ?? {},
        "enabled",
        "tabs",
        "defaultOpenLevel",
        "prefetch",
      ),
    { lazy: true },
  );
  return (
    <LayoutContext value={layout}>
      <TreeContextProvider tree={props.tree}>
        <Provider
          defaultOpenLevel={props.sidebar?.defaultOpenLevel}
          prefetch={props.sidebar?.prefetch}
        >
          <LayoutContainer {...props.containerProps}>
            {props.children}
          </LayoutContainer>
          <Panel
            head={
              <>
                <NavTitle class="inline-flex items-center gap-2.5 text-sm font-semibold" />
                {props.nav?.children}
              </>
            }
            tabDropdown={
              layout.props.tabs.length > 0 && (
                <Dropdown class="flex-1" tabs={layout.props.tabs} />
              )
            }
            tool={<PanelTools />}
            link={<PanelLinks />}
          />
          <Show when={props.sidebar?.enabled !== false}>
            <Root {...sidebarProps()} />
          </Show>
        </Provider>
      </TreeContextProvider>
    </LayoutContext>
  );
}

export type { DocsLayoutProps };
export { DocsLayout };
export { useFluxLayout } from "./context";
export type { NavigationPanelProps } from "./panel";
export { NavigationPanel } from "./panel";
export type { DocsSlots } from "./slot-types";
