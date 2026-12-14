import type { ComponentProps } from "@solidjs/web";

import {
  createContext,
  createSignal,
  omit,
  onSettled,
  useContext,
  type Accessor,
  type Component,
} from "solid-js";

export interface LinkProps extends Omit<ComponentProps<"a">, "href"> {
  href?: string;
  external?: boolean;
  prefetch?: boolean;
}

export interface ImageProps extends Omit<ComponentProps<"img">, "src"> {
  src?: string | { src: string; width?: number; height?: number };
  priority?: boolean;
}

export interface Framework {
  pathname: Accessor<string>;
  router: { push(url: string): void; replace(url: string): void };
  Link?: Component<LinkProps>;
  Image?: Component<ImageProps>;
}

export const FrameworkContext = createContext<Framework>({
  pathname: () => (typeof location === "undefined" ? "/" : location.pathname),
  router: {
    push: (url) => location.assign(url),
    replace: (url) => location.replace(url),
  },
});

export function usePathname() {
  return useContext(FrameworkContext).pathname;
}

export function useRouter() {
  return useContext(FrameworkContext).router;
}

export function Link(props: LinkProps) {
  const Internal = useContext(FrameworkContext).Link;
  const external = () =>
    props.external ?? /^(?:[\w+.-]+:|\/\/)/.test(props.href ?? "");
  const anchor = omit(props, "external", "prefetch");
  return (
    <>
      {Internal && !external() && !props.href?.startsWith("#") ? (
        <Internal {...props} />
      ) : (
        <a
          target={external() ? "_blank" : undefined}
          rel={external() ? "noreferrer noopener" : undefined}
          {...anchor}
          href={props.href ?? "#"}
        />
      )}
    </>
  );
}

export function Image(props: ImageProps) {
  const Custom = useContext(FrameworkContext).Image;
  if (Custom) return <Custom {...props} />;
  const source = () => (typeof props.src === "object" ? props.src : undefined);
  return (
    <img
      width={source()?.width}
      height={source()?.height}
      fetchpriority={props.priority ? "high" : undefined}
      {...omit(props, "src", "priority")}
      src={typeof props.src === "string" ? props.src : source()?.src}
    />
  );
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = createSignal(false);
  onSettled(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  });
  return matches;
}
