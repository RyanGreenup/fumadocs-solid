import type { ComponentProps, JSX } from "@solidjs/web";

import { omit } from "solid-js";

import { usePathname, Link } from "@/framework";
import { isActive } from "@/utils/urls";

import type { LinkItemType } from ".";

/** Whether a link leads to the current page. */
function isLinkItemActive(link: LinkItemType, pathname: string): boolean {
  if (link.type === "custom" || link.url === undefined || link.url === "") {
    return false;
  }
  if (link.active === "none") {
    return false;
  }

  return isActive(link.url, pathname, link.active === "nested-url");
}

/** A link of the layout, which knows whether it is active. */
function LinkItem(
  props: Omit<ComponentProps<"a">, "href"> & {
    item: Extract<LinkItemType, { url: string }>;
  },
): JSX.Element {
  const pathname = usePathname();

  const rest = omit(props, "item");
  return (
    <Link
      href={props.item.url}
      external={props.item.external}
      {...rest}
      data-active={String(isLinkItemActive(props.item, pathname()))}
    />
  );
}

export { isLinkItemActive, LinkItem };
