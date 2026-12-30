import type { ComponentProps, JSX } from "@solidjs/web";

import { Show, For } from "solid-js";

import type { TOCItemsProps as BlockItemsProps } from "@/components/toc/block";
import type { TOCItemsProps as ClerkItemsProps } from "@/components/toc/clerk";
import type { TOCItemsProps as DefaultItemsProps } from "@/components/toc/default";

import { TOCScrollArea, useTOCItems } from "@/components/toc";
import {
  TOCItems as BlockItems,
  TOCItem as BlockItem,
  TOCEmpty as BlockEmpty,
} from "@/components/toc/block";
import {
  TOCItems as ClerkItems,
  TOCItem as ClerkItem,
  TOCEmpty as ClerkEmpty,
} from "@/components/toc/clerk";
import {
  TOCItems as DefaultItems,
  TOCItem as DefaultItem,
  TOCEmpty as DefaultEmpty,
} from "@/components/toc/default";

const variants = {
  normal: { Items: DefaultItems, Item: DefaultItem, Empty: DefaultEmpty },
  clerk: { Items: ClerkItems, Item: ClerkItem, Empty: ClerkEmpty },
  block: { Items: BlockItems, Item: BlockItem, Empty: BlockEmpty },
};

type TOCContent = {
  container?: ComponentProps<"div">;
  header?: JSX.Element;
  footer?: JSX.Element;
} & (
  | { style?: "normal"; list?: DefaultItemsProps }
  | { style: "clerk"; list?: ClerkItemsProps }
  | { style: "block"; list?: BlockItemsProps }
);

/** The table of contents in one of its styles, in a scrolling area. */
function TOCList(props: {
  style?: keyof typeof variants;
  list?: DefaultItemsProps;
  class?: string;
  onSelect?: () => void;
}): JSX.Element {
  return (
    <TOCScrollArea class={props.class}>
      <Show when={variants[props.style ?? "normal"]} keyed>
        {(variant) => (
          <variant.Items {...props.list}>
            <For each={useTOCItems()} fallback={<variant.Empty />}>
              {(item) => <variant.Item item={item} onClick={props.onSelect} />}
            </For>
          </variant.Items>
        )}
      </Show>
    </TOCScrollArea>
  );
}

export type { TOCContent };
export { TOCList };
