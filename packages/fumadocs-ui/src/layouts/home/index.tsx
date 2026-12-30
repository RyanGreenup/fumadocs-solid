import type { ComponentProps, JSX } from "@solidjs/web";
import type { Component } from "solid-js";

import { dynamicComponent, merge, omit } from "solid-js";

import type { BaseLayoutProps, NavOptions, BaseSlots } from "@/layouts/shared";

import { baseSlots, useLinkItems } from "@/layouts/shared";

import { LayoutContext, useHomeLayout } from "./context";
import { Container } from "./slots/container";
import { Header } from "./slots/header";

interface HomeLayoutProps extends BaseLayoutProps, ComponentProps<"main"> {
  nav?: Nav;
  slots?: Partial<HomeSlots>;
}

interface Nav extends NavOptions {
  /**
   * Open mobile menu when hovering the trigger
   */
  enableHoverToOpen?: boolean;
}

interface HomeSlots extends BaseSlots {
  header: Component<ComponentProps<"header">>;
  container: Component<ComponentProps<"main">>;
}

const { useBaseSlots } = baseSlots({
  useProps() {
    return useHomeLayout().props;
  },
});

/** A layout with a navbar for pages outside the docs. */
function HomeLayout(props: HomeLayoutProps): JSX.Element {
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
  const base = useBaseSlots(props);
  const slots: HomeSlots = merge(base.baseSlots, {
    get header() {
      return props.slots?.header ?? InlineHeader;
    },
    get container() {
      return props.slots?.container ?? Container;
    },
  });
  const context = merge(useLinkItems(props), { props: base.baseProps, slots });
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

function InlineHeader(props: ComponentProps<"header">): JSX.Element {
  const layout = useHomeLayout();
  return <>{layout.props.nav?.component ?? <Header {...props} />}</>;
}

export type { HomeLayoutProps, HomeSlots };
export { HomeLayout };
export { useHomeLayout } from "./context";
