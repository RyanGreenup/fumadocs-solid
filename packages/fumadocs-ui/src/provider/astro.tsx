import type { JSX } from "@solidjs/web";

import { omit, onSettled } from "solid-js";

import type { Framework } from "@/framework";

import { FrameworkContext } from "@/framework";

import type { RootProviderProps as BaseProps } from "./base";

import { RootProvider as BaseProvider } from "./base";
import { colorScheme } from "./color-scheme";

interface RootProviderProps extends BaseProps {
  pathname: string;
  params?: Record<string, string | undefined>;
  navigate?: (
    url: string,
    options?: { history?: "push" | "replace" },
  ) => Promise<void>;
  components?: Pick<Framework, "Link" | "Image">;
}

/** Copies the color scheme to the document that Astro is about to swap in. */
function keepColorScheme(event: Event): void {
  const value = document.documentElement.getAttribute(colorScheme.attribute);
  if (
    value !== null &&
    "newDocument" in event &&
    event.newDocument instanceof Document
  ) {
    event.newDocument.documentElement.setAttribute(
      colorScheme.attribute,
      value,
    );
  }
}

/** Provides navigation through Astro, and the UI settings. */
function RootProvider(props: RootProviderProps): JSX.Element {
  const beforeSwap = (event: Event): void => {
    if (props.theme?.enabled !== false) {
      keepColorScheme(event);
    }
  };
  onSettled(() => {
    document.addEventListener("astro:before-swap", beforeSwap);
    return () => {
      document.removeEventListener("astro:before-swap", beforeSwap);
    };
  });
  const framework: Framework = {
    pathname: () => props.pathname,
    router: {
      push: (url) => {
        if (props.navigate) {
          props.navigate(url).catch(reportError);
        } else {
          location.assign(url);
        }
      },
      replace: (url) => {
        if (props.navigate) {
          props.navigate(url, { history: "replace" }).catch(reportError);
        } else {
          location.replace(url);
        }
      },
    },
    get Link() {
      return props.components?.Link;
    },
    get Image() {
      return props.components?.Image;
    },
  };
  const rest = omit(props, "components", "pathname", "navigate", "params");
  return (
    <FrameworkContext value={framework}>
      <BaseProvider {...rest} />
    </FrameworkContext>
  );
}

export type { RootProviderProps };
export { RootProvider };
