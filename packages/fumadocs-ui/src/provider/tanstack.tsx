import type { JSX } from "@solidjs/web";

import { Link, useLocation, useRouter } from "@tanstack/solid-router";
import { createMemo, omit } from "solid-js";

import type { Framework, LinkProps } from "@/framework";

import { FrameworkContext } from "@/framework";

import type { RootProviderProps as BaseProps } from "./base";

import { RootProvider as BaseProvider } from "./base";

interface RootProviderProps extends BaseProps {
  components?: Pick<Framework, "Link" | "Image">;
}

function RouterLink(props: LinkProps): JSX.Element {
  const router = useRouter();
  const target = createMemo(() => {
    const [path, hash] = (props.href ?? "").split(/#(?<hash>.*)/su);
    const [to, search] = path.split(/\?(?<search>.*)/su);
    return {
      to,
      hash,
      search: search ? router.options.parseSearch(search) : undefined,
    };
  });
  const rest = omit(props, "href", "prefetch", "external", "target");
  return (
    <Link
      {...rest}
      target={typeof props.target === "string" ? props.target : undefined}
      {...target()}
      preload={props.prefetch === false ? false : "intent"}
    />
  );
}

/** Provides navigation through TanStack Router, and the UI settings. */
function RootProvider(props: RootProviderProps): JSX.Element {
  const router = useRouter();
  const framework: Framework = {
    pathname: useLocation({ select: (location) => location.pathname }),
    router: {
      push: (href) => {
        router.navigate({ href }).catch(reportError);
      },
      replace: (href) => {
        router.navigate({ href, replace: true }).catch(reportError);
      },
    },
    get Link() {
      return props.components?.Link ?? RouterLink;
    },
    get Image() {
      return props.components?.Image;
    },
  };
  const rest = omit(props, "components");
  return (
    <FrameworkContext value={framework}>
      <BaseProvider {...rest} />
    </FrameworkContext>
  );
}

export type { RootProviderProps };
export { RootProvider };
