import type { JSX } from "@solidjs/web";

import { ChevronDown } from "@lucide/solid";
import { createMemo, createSignal, createUniqueId, Show } from "solid-js";

import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";

import { useGlassLayout } from "./context";

interface GroupProps {
  url?: string;
  external?: boolean;
  title: JSX.Element;
  icon?: JSX.Element;
  active: boolean;
  collapsible?: boolean;
  shouldOpen: boolean;
  children: JSX.Element;
}

function GroupLink(props: GroupProps & { id?: string }): JSX.Element {
  const layout = useGlassLayout();
  return (
    <Link
      id={props.id}
      href={props.url}
      external={props.external}
      aria-current={props.active ? "page" : undefined}
      class={cn(
        "inline-flex items-center gap-2 [&_svg]:size-4",
        props.collapsible === false &&
          "px-2.5 py-1.5 font-medium mt-4 first:mt-0",
        props.active
          ? "text-fd-primary"
          : "hover:underline hover:decoration-fd-muted-foreground hover:underline-offset-4 hover:decoration-dashed hover:text-fd-accent-foreground",
      )}
      onClick={() => {
        layout.slots.sidebar.drawerController.close();
      }}
    >
      {props.icon}
      {props.title}
    </Link>
  );
}

function GroupChevron(props: { open: boolean }): JSX.Element {
  return (
    <ChevronDown
      class={cn(
        "ms-auto text-fd-muted-foreground size-3.5! transition-transform",
        !props.open && "-rotate-90",
      )}
    />
  );
}

function CollapsibleGroup(props: GroupProps): JSX.Element {
  const shouldOpen = createMemo(() => props.shouldOpen);
  const [open, setOpen] = createSignal(
    (previous: boolean | undefined) => shouldOpen() || (previous ?? false),
  );
  const linkId = createUniqueId();
  return (
    <Collapsible
      open={open()}
      onOpenChange={(value) => {
        setOpen(value);
      }}
      class="mt-4 first:mt-0"
    >
      <Show
        when={props.url}
        fallback={
          <CollapsibleTrigger class="w-full px-2.5 py-1.5 font-medium inline-flex items-center gap-2 [&_svg]:size-4">
            {props.icon}
            {props.title}
            <GroupChevron open={open()} />
          </CollapsibleTrigger>
        }
      >
        <div class="flex w-full px-2.5 py-1.5 font-medium">
          <GroupLink {...props} id={linkId} />
          <CollapsibleTrigger aria-labelledby={linkId} class="flex-1">
            <GroupChevron open={open()} />
          </CollapsibleTrigger>
        </div>
      </Show>
      <CollapsibleContent class="flex flex-col">
        {props.children}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** A folder or menu in the sidebar, which collapses unless `collapsible` is false. */
function SidebarGroup(props: GroupProps): JSX.Element {
  return (
    <Show
      when={props.collapsible !== false}
      fallback={
        <>
          <Show
            when={props.url}
            fallback={
              <div class="w-full px-3 py-1.5 font-medium inline-flex items-center gap-2 [&_svg]:size-4 mt-4 first:mt-0">
                {props.icon}
                {props.title}
              </div>
            }
          >
            <GroupLink {...props} />
          </Show>
          {props.children}
        </>
      }
    >
      <CollapsibleGroup {...props} />
    </Show>
  );
}

export { SidebarGroup };
