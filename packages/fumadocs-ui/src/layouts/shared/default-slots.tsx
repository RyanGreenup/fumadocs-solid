import type { ComponentProps, JSX } from "@solidjs/web";
import type { Component } from "solid-js";

import { createMemo, omit, dynamicComponent } from "solid-js";

import { Link } from "@/framework";

import type { BaseLayoutProps } from ".";
import type {
  LanguageSelectProps,
  LanguageSelectTextProps,
} from "./slots/language-select";
import type {
  SearchTriggerProps,
  FullSearchTriggerProps,
} from "./slots/search-trigger";
import type { ThemeSwitchProps } from "./slots/theme-switch";

import { SearchTrigger, FullSearchTrigger } from "./slots/search-trigger";
import { ThemeSwitch } from "./slots/theme-switch";

interface BaseSlots {
  navTitle: Component<ComponentProps<"a">>;
  themeSwitch: Component<ThemeSwitchProps> | false;
  searchTrigger:
    | {
        sm: Component<SearchTriggerProps>;
        full: Component<FullSearchTriggerProps>;
      }
    | false;
  languageSelect:
    | {
        root: Component<LanguageSelectProps>;
        text: Component<LanguageSelectTextProps>;
      }
    | false;
}

interface BaseSlotsProps<
  P extends BaseLayoutProps = BaseLayoutProps,
> extends Pick<P, "nav"> {
  themeSwitch: Omit<NonNullable<P["themeSwitch"]>, "enabled">;
  searchToggle: Omit<NonNullable<P["searchToggle"]>, "enabled">;
}

type UseProps = () => BaseSlotsProps;

/** Creates the default theme switch. */
function createThemeSwitch(useProps: UseProps): Component<ThemeSwitchProps> {
  return function InlineThemeSwitch(props): JSX.Element {
    const layout = useProps();
    const options = createMemo(() => omit(layout.themeSwitch, "component"), {
      lazy: true,
    });
    return (
      <>
        {layout.themeSwitch.component ?? (
          <ThemeSwitch {...props} {...options()} />
        )}
      </>
    );
  };
}

/** Creates the default buttons that open the search dialog. */
function createSearchTriggers(
  useProps: UseProps,
): Exclude<BaseSlots["searchTrigger"], false> {
  return {
    sm(props): JSX.Element {
      const layout = useProps();
      return (
        <>
          {layout.searchToggle.components?.sm ?? (
            <SearchTrigger {...props} {...layout.searchToggle.sm} />
          )}
        </>
      );
    },
    full(props): JSX.Element {
      const layout = useProps();
      return (
        <>
          {layout.searchToggle.components?.lg ?? (
            <FullSearchTrigger {...props} {...layout.searchToggle.full} />
          )}
        </>
      );
    },
  };
}

/** Creates the default title link of the navbar. */
function createNavTitle(useProps: UseProps): Component<ComponentProps<"a">> {
  return function InlineNavTitle(props): JSX.Element {
    const layout = useProps();
    const title = createMemo(() => layout.nav?.title);
    const Title = dynamicComponent(() => {
      const value = title();
      return typeof value === "function" ? value : Link;
    });
    const content = (): JSX.Element => {
      const value = title();
      return typeof value === "function" ? props.children : value;
    };
    return (
      <Title
        {...props}
        href={
          layout.nav?.url ?? (typeof props.href === "string" ? props.href : "/")
        }
      >
        {content()}
      </Title>
    );
  };
}

export type { BaseSlots, BaseSlotsProps, UseProps };
export { createSearchTriggers, createNavTitle, createThemeSwitch };
