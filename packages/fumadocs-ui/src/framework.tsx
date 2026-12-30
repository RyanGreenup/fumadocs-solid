import type { ComponentProps, JSX } from "@solidjs/web";
import type { Accessor, Component } from "solid-js";

import {
  createContext,
  createSignal,
  omit,
  onSettled,
  useContext,
  Show,
} from "solid-js";

interface LinkProps extends Omit<ComponentProps<"a">, "href"> {
  href?: string;
  external?: boolean;
  prefetch?: boolean;
}

interface ImageProps extends Omit<ComponentProps<"img">, "src"> {
  src?: string | { src: string; width?: number; height?: number };
  priority?: boolean;
}

interface Framework {
  pathname: Accessor<string>;
  router: { push: (url: string) => void; replace: (url: string) => void };
  Link?: Component<LinkProps>;
  Image?: Component<ImageProps>;
}

const FrameworkContext = createContext<Framework>({
  pathname: () => (typeof location === "undefined" ? "/" : location.pathname),
  router: {
    push: (url) => {
      location.assign(url);
    },
    replace: (url) => {
      location.replace(url);
    },
  },
});

/** Reads the pathname of the current page. */
function usePathname(): Accessor<string> {
  return useContext(FrameworkContext).pathname;
}

/** Reads the framework's client-side navigation. */
function useRouter(): Framework["router"] {
  return useContext(FrameworkContext).router;
}

/** The framework's link, or a plain `a` for external URLs and hashes. */
function Link(props: LinkProps): JSX.Element {
  const Internal = useContext(FrameworkContext).Link;
  const external = (): boolean =>
    props.external ?? /^(?:[\w+.-]+:|\/\/)/u.test(props.href ?? "");
  const anchor = omit(props, "external", "prefetch");
  return (
    <>
      <Show
        when={!external() && props.href?.startsWith("#") !== true && Internal}
        keyed
        fallback={
          <a
            target={external() ? "_blank" : undefined}
            rel={external() ? "noreferrer noopener" : undefined}
            {...anchor}
            href={props.href ?? "#"}
          />
        }
      >
        {(Component) => <Component {...props} />}
      </Show>
    </>
  );
}

function NativeImage(props: ImageProps): JSX.Element {
  const source = ():
    | { src: string; width?: number; height?: number }
    | undefined => (typeof props.src === "object" ? props.src : undefined);
  const rest = omit(props, "src", "priority");
  return (
    <img
      alt={props.alt}
      width={source()?.width}
      height={source()?.height}
      fetchpriority={props.priority === true ? "high" : undefined}
      {...rest}
      src={typeof props.src === "string" ? props.src : source()?.src}
    />
  );
}

/** The framework's image component, or a plain `img` without one. */
function Image(props: ImageProps): JSX.Element {
  const Custom = useContext(FrameworkContext).Image ?? NativeImage;
  return <Custom {...props} />;
}

/** Tracks whether a media query matches. It is `false` until mounted. */
function useMediaQuery(query: string): Accessor<boolean> {
  const [matches, setMatches] = createSignal(false);
  onSettled(() => {
    const media = globalThis.matchMedia(query);
    const update = (): void => {
      setMatches(media.matches);
    };
    update();
    media.addEventListener("change", update);
    return () => {
      media.removeEventListener("change", update);
    };
  });
  return matches;
}

export type { LinkProps, ImageProps, Framework };
export { FrameworkContext, usePathname, useRouter, Link, Image, useMediaQuery };
