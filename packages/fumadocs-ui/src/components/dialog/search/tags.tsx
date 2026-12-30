import type { ComponentProps, JSX } from "@solidjs/web";

import { ToggleGroup, Toggle } from "@ui-sdk/solid/toggle";
import { createContext, omit, useContext } from "solid-js";

import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";
import { t } from "@/utils/t";

interface TagsListState {
  value?: string;
  onValueChange: (value: string | undefined) => void;
  allowClear: boolean;
}

const TagsListContext = createContext<TagsListState>();

interface TagsListProps extends ComponentProps<"div"> {
  tag?: string;
  onTagChange: (tag: string | undefined) => void;
  allowClear?: boolean;
}

/** A row of tags that filter the results. */
function TagsList(props: TagsListProps): JSX.Element {
  const context = {
    get value() {
      return props.tag;
    },
    get allowClear() {
      return props.allowClear ?? false;
    },
    onValueChange: (value?: string) => {
      props.onTagChange(value);
    },
  };
  const rest = omit(props, "tag", "onTagChange", "allowClear", "children");
  return (
    <ToggleGroup
      aria-label={t("Filter search results")}
      {...rest}
      style={definedStyle(props.style)}
      class={cn("flex items-center gap-1 flex-wrap", props.class)}
      value={props.tag === undefined ? [] : [props.tag]}
      deselectable={context.allowClear}
      onValueChange={(values) => {
        context.onValueChange(values[0]);
      }}
    >
      <TagsListContext value={context}>{props.children}</TagsListContext>
    </ToggleGroup>
  );
}

/** One tag of `<TagsList />`. */
function TagsListItem(
  props: ComponentProps<"button"> & { value: string },
): JSX.Element {
  const tags = useTagsList();
  return (
    <Toggle
      {...props}
      style={definedStyle(props.style)}
      disabled={props.disabled === "" || props.disabled}
      data-active={String(props.value === tags.value)}
      class={cn(
        "rounded-md border px-2 py-0.5 text-xs font-medium text-fd-muted-foreground transition-colors",
        props.value === tags.value && "bg-fd-accent text-fd-accent-foreground",
        props.class,
      )}
    />
  );
}

/** Reads the selected tag. */
function useTagsList(): TagsListState {
  return useContext(TagsListContext);
}

export type { TagsListProps };
export { TagsList, TagsListItem, useTagsList };
