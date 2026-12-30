import type { ComponentProps, JSX } from "@solidjs/web";

import { FileIcon, FolderIcon, FolderOpen } from "@lucide/solid";
import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";

const itemClass =
  "flex flex-row items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-fd-accent hover:text-fd-accent-foreground [&_svg]:size-4";

/** A box that lists files and folders. */
export function Files(props: ComponentProps<"div">): JSX.Element {
  return (
    <div
      {...props}
      class={cn("not-prose rounded-md border bg-fd-card p-2", props.class)}
    />
  );
}

export interface FileProps extends ComponentProps<"div"> {
  name: string;
  icon?: JSX.Element;
}

export interface FolderProps extends ComponentProps<"div"> {
  name: string;
  disabled?: boolean;
  defaultOpen?: boolean;
}

/** One file of a list, with an optional icon. */
export function File(props: FileProps): JSX.Element {
  const rest = omit(props, "name", "icon", "children");
  return (
    <div {...rest} class={cn(itemClass, props.class)}>
      <Show when={props.icon === undefined} fallback={props.icon}>
        <FileIcon />
      </Show>
      {props.name}
    </div>
  );
}

/** A folder of a list, which opens to show its files. */
export function Folder(props: FolderProps): JSX.Element {
  const rest = omit(props, "name", "children");
  return (
    <Collapsible
      {...rest}
      style={props.style === false ? undefined : props.style}
    >
      <CollapsibleTrigger class={cn(itemClass, "w-full")}>
        {(state) => (
          <>
            <Show when={state.open} fallback={<FolderIcon />}>
              <FolderOpen />
            </Show>
            {props.name}
          </>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div class="ms-2 flex flex-col border-l ps-2">{props.children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}
