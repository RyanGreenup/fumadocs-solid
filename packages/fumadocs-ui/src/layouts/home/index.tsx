import type { ComponentProps } from "@solidjs/web";

import {
  type Component,
  createContext,
  dynamicComponent,
  merge,
  omit,
  useContext,
} from "solid-js";

import type { BaseLayoutProps, NavOptions } from "@/layouts/shared";
import type { LinkItemType } from "@/layouts/shared";

import {
  baseSlots,
  useLinkItems,
  type BaseSlots,
  type BaseSlotsProps,
} from "@/layouts/shared";

import { Container } from "./slots/container";
import { Header } from "./slots/header";

export interface HomeLayoutProps
  extends BaseLayoutProps, ComponentProps<"main"> {
  nav?: Nav;
  slots?: Partial<HomeSlots>;
}

interface Nav extends NavOptions {
  /**
   * Open mobile menu when hovering the trigger
   */
  enableHoverToOpen?: boolean;
}

export interface HomeSlots extends BaseSlots {
  header: Component<ComponentProps<"header">>;
  container: Component<ComponentProps<"main">>;
}

const LayoutContext = createContext<{
  props: BaseSlotsProps<HomeLayoutProps>;
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
  slots: HomeSlots;
} | null>(null);

export function useHomeLayout() {
  const context = useContext(LayoutContext);
  if (!context)
    throw new Error(
      "Please use this component under <HomeLayout /> (`fumadocs-ui/layouts/home`).",
    );
  return context;
}

const { useBaseSlots } = baseSlots({
  useProps() {
    return useHomeLayout().props;
  },
});

export function HomeLayout(props: HomeLayoutProps) {
  const rest = omit(
    props,
    "nav",
    "slots",
    "children",
    "i18n",
    "githubUrl",
    "links",
    "themeSwitch",
    "searchToggle",
  );
  const { baseSlots, baseProps } = useBaseSlots(props);
  const slots: HomeSlots = merge(baseSlots, {
    get header() {
      return props.slots?.header ?? InlineHeader;
    },
    get container() {
      return props.slots?.container ?? Container;
    },
  });
  const context = merge(useLinkItems(props), { props: baseProps, slots });
  const Layout = dynamicComponent(() => slots.container);
  const Nav = dynamicComponent(
    () => props.nav?.enabled !== false && slots.header,
  );

  return (
    <LayoutContext value={context}>
      <Layout {...rest}>
        <Nav />
        {props.children}
      </Layout>
    </LayoutContext>
  );
}

function InlineHeader(props: ComponentProps<"header">) {
  const layout = useHomeLayout();
  return <>{layout.props.nav?.component ?? <Header {...props} />}</>;
}
