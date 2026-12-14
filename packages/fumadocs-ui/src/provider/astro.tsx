import { omit, onSettled } from "solid-js";

import { FrameworkContext, type Framework } from "@/framework";

import {
  RootProvider as BaseProvider,
  type RootProviderProps as BaseProps,
} from "./base";
import { colorScheme } from "./color-scheme";

export interface RootProviderProps extends BaseProps {
  pathname: string;
  params?: Record<string, string | undefined>;
  navigate?: (
    url: string,
    options?: { history?: "push" | "replace" },
  ) => Promise<void>;
  components?: Pick<Framework, "Link" | "Image">;
}

export function RootProvider(props: RootProviderProps) {
  onSettled(() => {
    const beforeSwap = (event: Event) => {
      if (props.theme?.enabled === false) return;
      const next = (event as Event & { newDocument: Document }).newDocument;
      const value = document.documentElement.getAttribute(
        colorScheme.attribute,
      );
      if (value !== null)
        next.documentElement.setAttribute(colorScheme.attribute, value);
    };
    document.addEventListener("astro:before-swap", beforeSwap);
    return () => document.removeEventListener("astro:before-swap", beforeSwap);
  });
  const framework: Framework = {
    pathname: () => props.pathname,
    router: {
      push: (url) =>
        props.navigate ? void props.navigate(url) : location.assign(url),
      replace: (url) =>
        props.navigate
          ? void props.navigate(url, { history: "replace" })
          : location.replace(url),
    },
    ...props.components,
  };
  return (
    <FrameworkContext value={framework}>
      <BaseProvider
        {...omit(props, "components", "pathname", "navigate", "params")}
      />
    </FrameworkContext>
  );
}
