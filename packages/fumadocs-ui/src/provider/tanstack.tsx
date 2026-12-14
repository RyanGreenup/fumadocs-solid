import { Link, useLocation, useRouter } from "@tanstack/solid-router";
import { createMemo, omit } from "solid-js";

import { FrameworkContext, type Framework, type LinkProps } from "@/framework";

import {
  RootProvider as BaseProvider,
  type RootProviderProps as BaseProps,
} from "./base";

export interface RootProviderProps extends BaseProps {
  components?: Pick<Framework, "Link" | "Image">;
}

function RouterLink(props: LinkProps) {
  const router = useRouter();
  const target = createMemo(() => {
    const [path, hash] = (props.href ?? "").split(/#(.*)/s);
    const [to, search] = path.split(/\?(.*)/s);
    return {
      to,
      hash,
      search: search ? router.options.parseSearch(search) : undefined,
    };
  });
  return (
    <Link
      {...omit(props, "href", "prefetch", "external", "target")}
      target={typeof props.target === "string" ? props.target : undefined}
      {...target()}
      preload={props.prefetch === false ? false : "intent"}
    />
  );
}

export function RootProvider(props: RootProviderProps) {
  const router = useRouter();
  const framework: Framework = {
    pathname: useLocation({ select: (location) => location.pathname }),
    router: {
      push: (href) => void router.navigate({ href }),
      replace: (href) => void router.navigate({ href, replace: true }),
    },
    Link: props.components?.Link ?? RouterLink,
    Image: props.components?.Image,
  };
  return (
    <FrameworkContext value={framework}>
      <BaseProvider {...omit(props, "components")} />
    </FrameworkContext>
  );
}
