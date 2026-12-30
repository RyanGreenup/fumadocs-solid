import type { JSX, ComponentProps } from "@solidjs/web";

import { SearchIcon } from "@lucide/solid";
import { CommandInput } from "@ui-sdk/solid/command";
import { Dialog, DialogClose, DialogBackdrop } from "@ui-sdk/solid/dialog";
import { omit } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { useRouter } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { SearchDialogProps, SearchItemType } from "./search/context";

import { RootContext, partClass, useSearch } from "./search/context";

/** The root of the search dialog, which opens a selected result. */
function SearchDialog(props: SearchDialogProps): JSX.Element {
  const router = useRouter();
  const context = {
    get open() {
      return props.open;
    },
    get search() {
      return props.search;
    },
    get isLoading() {
      return props.isLoading ?? false;
    },
    get data() {
      return props.data;
    },
    get error() {
      return props.error;
    },
    get query() {
      return props.data?.query ?? props.search;
    },
    onOpenChange: (value: boolean) => {
      props.onOpenChange(value);
    },
    onSearchChange: (value: string) => {
      props.onSearchChange(value);
    },
    onSelect(item: SearchItemType) {
      if (item.type === "action") {
        item.onSelect();
      } else if (item.external === true) {
        window.open(item.url, "_blank")?.focus();
      } else {
        router.push(item.url);
      }
      props.onOpenChange(false);
      props.onSelect?.(item);
    },
  };
  return (
    <Dialog
      open={props.open}
      onOpenChange={context.onOpenChange}
      controller={props.dialogController}
    >
      <RootContext value={context}>{props.children}</RootContext>
    </Dialog>
  );
}

/** The row with the input of the search dialog. */
function SearchDialogHeader(props: ComponentProps<"div">): JSX.Element {
  return (
    <div
      {...props}
      class={cn("flex flex-row items-center gap-2 p-3", props.class)}
    />
  );
}

/** The search input. */
function SearchDialogInput(
  props: ComponentProps<typeof CommandInput>,
): JSX.Element {
  return (
    <CommandInput
      data-fd-search-dialog-input=""
      aria-label={t("Search")}
      placeholder={t("Search")}
      {...props}
      class={(state) =>
        cn(
          "w-0 flex-1 bg-transparent text-lg placeholder:text-fd-muted-foreground focus-visible:outline-hidden",
          partClass(props.class, state),
        )
      }
    />
  );
}

/** The button that closes the search dialog. */
function SearchDialogClose(
  props: Omit<ComponentProps<typeof DialogClose>, "children"> & {
    children?: JSX.Element;
  },
): JSX.Element {
  const rest = omit(props, "children");
  return (
    <DialogClose
      {...rest}
      class={(state) =>
        cn(
          buttonVariants({
            variant: "outline",
            size: "sm",
            class: "font-mono text-fd-muted-foreground",
          }),
          partClass(props.class, state),
        )
      }
    >
      {props.children ?? "ESC"}
      <span class="sr-only">{t("Close Search", { note: "aria-label" })}</span>
    </DialogClose>
  );
}

/** The row below the results, hidden while it is empty. */
function SearchDialogFooter(props: ComponentProps<"div">): JSX.Element {
  return (
    <div
      {...props}
      class={cn("bg-fd-secondary/50 p-3 empty:hidden", props.class)}
    />
  );
}

/** The backdrop of the search dialog. */
function SearchDialogOverlay(
  props: ComponentProps<typeof DialogBackdrop>,
): JSX.Element {
  return (
    <DialogBackdrop
      {...props}
      class={(state) =>
        cn(
          "fixed inset-0 z-50 backdrop-blur-xs bg-fd-overlay data-open:animate-fd-fade-in data-closed:animate-fd-fade-out",
          partClass(props.class, state),
        )
      }
    />
  );
}

/** The search icon, which pulses while a search runs. */
function SearchDialogIcon(
  props: ComponentProps<typeof SearchIcon>,
): JSX.Element {
  const search = useSearch();
  return (
    <SearchIcon
      {...props}
      class={cn(
        "size-5 text-fd-muted-foreground",
        search.isLoading && "animate-pulse duration-400",
        props.class,
      )}
    />
  );
}

export {
  SearchDialog,
  SearchDialogHeader,
  SearchDialogInput,
  SearchDialogClose,
  SearchDialogFooter,
  SearchDialogOverlay,
  SearchDialogIcon,
};
export type { SearchItemType, SearchDialogProps } from "./search/context";
export { useSearch } from "./search/context";
export { SearchDialogContent } from "./search/content";
export type { TagsListProps } from "./search/tags";
export { TagsList, TagsListItem, useTagsList } from "./search/tags";
export { SearchDialogListItem } from "./search/item";
export { SearchDialogList, SearchDialogListTable } from "./search/list";
export type { SharedProps } from "@/contexts/search";
