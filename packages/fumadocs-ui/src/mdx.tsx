import type { ComponentProps } from "@solidjs/web";
import type { LoaderConfig, LoaderOutput, Page } from "fumadocs-core/source";

import { type Component, omit } from "solid-js";

import {
  Callout,
  CalloutContainer,
  CalloutDescription,
  CalloutTitle,
} from "@/components/callout";
import { Card, Cards } from "@/components/card";
import {
  CodeBlock,
  type CodeBlockProps,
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
type MdxAttributes = { className?: string; tabIndex?: number };

function mdx<P extends object>(Tag: Component<P>) {
  return function MdxComponent(props: P & MdxAttributes) {
    if (!("className" in props || "tabIndex" in props))
      return <Tag {...props} />;
    const attrs = omit(props, "className", "tabIndex") as P;
    return <Tag class={props.className} tabindex={props.tabIndex} {...attrs} />;
  };
}

type MdxImageProps = Omit<ComponentProps<typeof FrameworkImage>, "src"> & {
  src?:
    | ComponentProps<"img">["src"]
    | ComponentProps<typeof FrameworkImage>["src"];
  srcSet?: string;
};

function Image(props: MdxImageProps) {
  return (
    <FrameworkImage
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 900px"
      srcset={props.srcSet}
      {...omit(props, "srcSet")}
      src={props.src === false ? undefined : (props.src ?? undefined)}
      class={cn("rounded-lg", props.class)}
    />
  );
}

function Table(props: ComponentProps<"table">) {
  return (
    <div class="relative overflow-auto prose-no-margin my-6" tabindex={0}>
      <table {...props} />
    </div>
  );
}

function heading(as: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") {
  return mdx((props: ComponentProps<"h1">) => <Heading as={as} {...props} />);
}

type MdxPreProps = Omit<ComponentProps<"pre">, "title"> &
  Pick<
    CodeBlockProps,
    | "title"
    | "icon"
    | "allowCopy"
    | "keepBackground"
    | "Actions"
    | "viewportProps"
  >;

const defaultMdxComponents = {
  CodeBlockTab: mdx(CodeBlockTab),
  CodeBlockTabs: mdx(CodeBlockTabs),
  CodeBlockTabsList: mdx(CodeBlockTabsList),
  CodeBlockTabsTrigger: mdx(CodeBlockTabsTrigger),
  pre: mdx((props: MdxPreProps) => (
    <CodeBlock {...(omit(props, "children", "ref") as CodeBlockProps)}>
      <Pre ref={props.ref}>{props.children}</Pre>
    </CodeBlock>
  )),
  Card: mdx(Card),
  Cards: mdx(Cards),
  a: mdx(
    (
      props: ComponentProps<"a"> & { external?: boolean; prefetch?: boolean },
    ) => (
      <Link
        {...props}
        href={
          props.href === false || props.href == null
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
          props.href ? source.resolveHref(String(props.href), page) : props.href
        }
      />
    );
  };
}

export { defaultMdxComponents as default };
