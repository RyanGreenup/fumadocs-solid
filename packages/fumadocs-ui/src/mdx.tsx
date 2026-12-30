import type { ComponentProps, JSX } from "@solidjs/web";
import type { LoaderConfig, LoaderOutput, Page } from "fumadocs-core/source";
import type { Component } from "solid-js";

import { omit } from "solid-js";

import type { CodeBlockProps } from "@/components/codeblock";

import {
  Callout,
  CalloutContainer,
  CalloutDescription,
  CalloutTitle,
} from "@/components/callout";
import { Card, Cards } from "@/components/card";
import {
  CodeBlock,
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
  Pre,
} from "@/components/codeblock";
import { Heading } from "@/components/heading";
import { Image as FrameworkImage, Link } from "@/framework";
import { cn } from "@/utils/cn";

// MDX can emit either HTML attributes or camel-cased JSX properties.
interface MdxAttributes {
  className?: string;
  tabIndex?: number;
}

interface HtmlAttributes {
  class?: string;
  tabindex?: number;
}

function mdx<P extends object>(Tag: Component<P>): Component<P & MdxAttributes>;
function mdx(Tag: Component<HtmlAttributes>): Component<MdxAttributes> {
  return function MdxComponent(props): JSX.Element {
    const attrs = omit(props, "className", "tabIndex");
    return <Tag class={props.className} tabindex={props.tabIndex} {...attrs} />;
  };
}

type MdxImageProps = Omit<ComponentProps<typeof FrameworkImage>, "src"> & {
  src?:
    | ComponentProps<"img">["src"]
    | ComponentProps<typeof FrameworkImage>["src"];
  srcSet?: string;
};

function Image(props: MdxImageProps): JSX.Element {
  const rest = omit(props, "srcSet");
  return (
    <FrameworkImage
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 900px"
      srcset={props.srcSet}
      {...rest}
      src={props.src === false ? undefined : (props.src ?? undefined)}
      class={cn("rounded-lg", props.class)}
    />
  );
}

function Table(props: ComponentProps<"table">): JSX.Element {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard users must focus the area to scroll it
    <div class="relative overflow-auto prose-no-margin my-6" tabindex={0}>
      <table {...props} />
    </div>
  );
}

function heading(
  as: "h1" | "h2" | "h3" | "h4" | "h5" | "h6",
): Component<ComponentProps<"h1"> & MdxAttributes> {
  return mdx((props: ComponentProps<"h1">) => <Heading as={as} {...props} />);
}

type MdxPreProps = Omit<CodeBlockProps, "ref"> &
  Pick<ComponentProps<"pre">, "ref">;

const defaultMdxComponents = {
  CodeBlockTab: mdx(CodeBlockTab),
  CodeBlockTabs: mdx(CodeBlockTabs),
  CodeBlockTabsList: mdx(CodeBlockTabsList),
  CodeBlockTabsTrigger: mdx(CodeBlockTabsTrigger),
  pre: mdx((props: MdxPreProps) => {
    const block = omit(props, "children", "ref");
    return (
      <CodeBlock {...block}>
        <Pre ref={props.ref}>{props.children}</Pre>
      </CodeBlock>
    );
  }),
  Card: mdx(Card),
  Cards: mdx(Cards),
  a: mdx(
    (
      props: ComponentProps<"a"> & { external?: boolean; prefetch?: boolean },
    ) => (
      <Link
        {...props}
        href={
          props.href === false ||
          props.href === undefined ||
          props.href === null
            ? undefined
            : String(props.href)
        }
      />
    ),
  ),
  img: mdx(Image),
  h1: heading("h1"),
  h2: heading("h2"),
  h3: heading("h3"),
  h4: heading("h4"),
  h5: heading("h5"),
  h6: heading("h6"),
  table: mdx(Table),
  Callout: mdx(Callout),
  CalloutContainer: mdx(CalloutContainer),
  CalloutTitle: mdx(CalloutTitle),
  CalloutDescription: mdx(CalloutDescription),
};

/** Creates a link that resolves relative file paths against a page's source. */
export function createRelativeLink<C extends LoaderConfig>(
  source: LoaderOutput<C>,
  page: Page | C["page"],
  OverrideLink: Component<ComponentProps<"a">> = defaultMdxComponents.a,
): Component<ComponentProps<"a">> {
  return function RelativeLink(props) {
    return (
      <OverrideLink
        {...props}
        href={
          typeof props.href === "string" && props.href !== ""
            ? source.resolveHref(props.href, page)
            : props.href
        }
      />
    );
  };
}

export { defaultMdxComponents as default };
