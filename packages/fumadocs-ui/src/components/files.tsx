import type { ComponentProps, JSX } from "@solidjs/web";

import { FileIcon, FolderIcon, FolderOpen } from "@lucide/solid";
import { omit } from "solid-js";

import { cn } from "@/utils/cn";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";

const itemClass =
  "flex flex-row items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-fd-accent hover:text-fd-accent-foreground [&_svg]:size-4";

export function Files(props: ComponentProps<"div">) {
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

export function File(props: FileProps) {
  return (
    <div
      {...omit(props, "name", "icon", "children")}
      class={cn(itemClass, props.class)}
    >
      {props.icon === undefined ? <FileIcon /> : props.icon}
      {props.name}
    </div>
  );
}

export function Folder(props: FolderProps) {
  return (
    <Collapsible
      {...omit(props, "name", "children")}
      style={props.style === false ? undefined : props.style}
    >
      <CollapsibleTrigger class={cn(itemClass, "w-full")}>
        {(state) => (
          <>
            {state.open ? <FolderOpen /> : <FolderIcon />}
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
