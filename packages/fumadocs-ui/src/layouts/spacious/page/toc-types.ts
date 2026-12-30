import type { JSX } from "@solidjs/web";

import type { TOCItemsProps as BlockItemsProps } from "@/components/toc/block";
import type { TOCItemsProps as ClerkItemsProps } from "@/components/toc/clerk";
import type { TOCItemsProps as DefaultItemsProps } from "@/components/toc/default";

type TOCStyle =
  | { style?: "block"; list?: BlockItemsProps }
  | { style: "normal"; list?: DefaultItemsProps }
  | { style: "clerk"; list?: ClerkItemsProps };

type TOCContent = {
  /**
   * Custom content in TOC container, before the main TOC
   */
  header?: JSX.Element;
  /**
   * Custom content in TOC container, after the main TOC
   */
  footer?: JSX.Element;
} & TOCStyle;

export type { TOCContent };
