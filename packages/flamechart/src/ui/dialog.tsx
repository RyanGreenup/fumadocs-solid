import type { ComponentProps, JSX } from "@solidjs/web";

import {
  DialogBackdrop,
  DialogContent as Content,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/solid/dialog";
import { cn } from "cn";
import { omit } from "solid-js";

type DialogContentProps = Omit<
  ComponentProps<typeof Content>,
  "children" | "class"
> & {
  children?: JSX.Element;
  class?: string;
  description: string;
  title: string;
};

/** A centred dialog panel with a title and description, styled like the fumadocs search dialog. */
function DialogContent(props: DialogContentProps): JSX.Element {
  const rest = omit(props, "children", "class", "description", "title");
  return (
    <>
      <DialogBackdrop class="fixed inset-0 z-50 bg-fd-overlay backdrop-blur-xs data-closed:animate-fd-fade-out data-open:animate-fd-fade-in" />
      <Content
        {...rest}
        class={cn(
          "fixed top-1/2 left-1/2 z-50 m-0 flex max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-xl border border-fd-border bg-fd-popover p-5 text-fd-popover-foreground shadow-2xl focus-visible:outline-hidden data-closed:animate-fd-dialog-out data-open:animate-fd-dialog-in",
          props.class,
        )}
      >
        <div class="flex flex-col gap-1">
          <DialogTitle class="text-base font-semibold">
            {props.title}
          </DialogTitle>
          <DialogDescription class="text-sm text-fd-muted-foreground">
            {props.description}
          </DialogDescription>
        </div>
        {props.children}
      </Content>
    </>
  );
}

export { DialogContent };
export { Dialog } from "@ui-sdk/solid/dialog";
