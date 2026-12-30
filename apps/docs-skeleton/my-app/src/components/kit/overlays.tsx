import type { JSX } from "@solidjs/web";

import { ChevronDown, X } from "@lucide/solid";
import {
  Dialog as SdkDialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/solid/dialog";
import {
  Menu as SdkMenu,
  MenuContent,
  MenuGroup as SdkMenuGroup,
  MenuGroupLabel,
  MenuItem as SdkMenuItem,
  MenuSeparator as SdkMenuSeparator,
  MenuTrigger,
} from "@ui-sdk/solid/menu";
import { PopoverTitle } from "@ui-sdk/solid/popover";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import {
  Popover as PopoverRoot,
  PopoverContent,
  PopoverTrigger,
} from "fumadocs-ui/components/ui/popover";
import { Show } from "solid-js";

import { cn } from "../../lib/cn";
import { popup, popupItem } from "./styles";

const trigger = cn(
  buttonVariants({ variant: "secondary" }),
  "not-prose gap-1.5 px-3 py-1.5",
);

const fade =
  "transition-[opacity,scale] duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0";

export interface DialogProps {
  /** The text of the button that opens it. */
  trigger: string;
  /** The heading, which also names the dialog. */
  title: string;
  description?: string;
  class?: string;
  children?: JSX.Element;
}

/** Content that opens over the page from a button. Any Markdown can go inside. */
export function Dialog(props: DialogProps): JSX.Element {
  return (
    <SdkDialog>
      <DialogTrigger class={trigger}>{props.trigger}</DialogTrigger>
      <DialogBackdrop
        class={cn("fixed inset-0 z-50 bg-fd-overlay backdrop-blur-xs", fade)}
      />
      <DialogContent
        class={cn(
          "fixed top-1/2 left-1/2 z-50 flex max-h-[85vh] w-[min(32rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-3 overflow-y-auto rounded-2xl border bg-fd-popover p-6 text-sm text-fd-popover-foreground shadow-(--shadow-dialog) outline-none data-starting-style:scale-95 data-ending-style:scale-95",
          fade,
          props.class,
        )}
      >
        <DialogTitle class="not-prose pe-8 text-lg font-semibold">
          {props.title}
        </DialogTitle>
        <Show when={props.description}>
          <DialogDescription class="not-prose text-fd-muted-foreground">
            {props.description}
          </DialogDescription>
        </Show>
        <div class="*:first:mt-0 *:last:mb-0">{props.children}</div>
        <DialogClose
          aria-label="Close"
          class={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            "absolute end-3 top-3",
          )}
        >
          <X aria-hidden="true" />
        </DialogClose>
      </DialogContent>
    </SdkDialog>
  );
}

export interface PopoverProps {
  /** The text of the button that opens it. */
  trigger: string;
  /** A heading, which also names the popover. Without one, the trigger's text does. */
  title?: string;
  children?: JSX.Element;
}

/** A small panel of extra detail that opens next to its button. */
export function Popover(props: PopoverProps): JSX.Element {
  return (
    <PopoverRoot>
      <PopoverTrigger class={trigger}>
        {props.trigger}
        <ChevronDown
          aria-hidden="true"
          class="size-4 text-fd-muted-foreground"
        />
      </PopoverTrigger>
      <PopoverContent
        aria-label={(props.title ?? "") === "" ? props.trigger : undefined}
        class="w-auto max-w-sm p-3 *:first:mt-0 *:last:mb-0"
      >
        <Show when={props.title}>
          <PopoverTitle class="mb-1 font-semibold">{props.title}</PopoverTitle>
        </Show>
        {props.children}
      </PopoverContent>
    </PopoverRoot>
  );
}

export interface MenuProps {
  /** The text of the button that opens it. */
  trigger: string;
  children?: JSX.Element;
}

/** A list of links or actions that opens from a button. Put `<MenuItem>`s inside. */
export function Menu(props: MenuProps): JSX.Element {
  return (
    <SdkMenu>
      <MenuTrigger class={trigger}>
        {props.trigger}
        <ChevronDown
          aria-hidden="true"
          class="size-4 text-fd-muted-foreground"
        />
      </MenuTrigger>
      <MenuContent class={cn(popup, "min-w-44")} sideOffset={4} align="start">
        {props.children}
      </MenuContent>
    </SdkMenu>
  );
}

export interface MenuItemProps {
  /** Makes the item a link to this address. */
  href?: string;
  disabled?: boolean;
  onSelect?: () => void;
  children?: JSX.Element;
}

/** One entry of a `Menu`: an action, or a link when it has an `href`. */
export function MenuItem(props: MenuItemProps): JSX.Element {
  return (
    <SdkMenuItem
      disabled={props.disabled}
      onSelect={props.onSelect}
      class={popupItem}
      render={
        props.href === undefined
          ? undefined
          : (p) => (
              <a {...p} href={props.href}>
                {p.children}
              </a>
            )
      }
    >
      {props.children}
    </SdkMenuItem>
  );
}

/** Menu items under a shared label. */
export function MenuGroup(props: {
  label: string;
  children?: JSX.Element;
}): JSX.Element {
  return (
    <SdkMenuGroup>
      <MenuGroupLabel class="px-2 pt-1.5 pb-1 text-xs font-medium text-fd-muted-foreground">
        {props.label}
      </MenuGroupLabel>
      {props.children}
    </SdkMenuGroup>
  );
}

/** A line between groups of menu items. */
export function MenuSeparator(): JSX.Element {
  return <SdkMenuSeparator class="-mx-1 my-1 h-px bg-fd-border" />;
}
