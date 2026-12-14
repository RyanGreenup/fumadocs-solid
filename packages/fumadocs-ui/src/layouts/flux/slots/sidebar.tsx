"use client";

import { Dialog, DialogContent } from "@ui-sdk/react/dialog";
import { cva } from "class-variance-authority";
import { XIcon, SidebarIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useRef } from "react";

import * as Base from "@/components/sidebar/base";
import { createLinkItemRenderer } from "@/components/sidebar/link-item";
import {
  createPageTreeRenderer,
  type SidebarPageTreeComponents,
} from "@/components/sidebar/page-tree";
import { cn } from "@/utils/cn";
import { mergeRefs } from "@/utils/merge-refs";
import { t } from "@/utils/t";

import { useFluxLayout } from "..";
import { NAVIGATION_PANEL } from "../navigation-panel";

const itemVariants = cva(
  "relative flex flex-row items-center gap-2 rounded-lg p-2 text-start text-fd-muted-foreground wrap-anywhere [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        link: "transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none data-[active=true]:bg-fd-primary/10 data-[active=true]:text-fd-primary data-[active=true]:hover:transition-colors",
        button:
          "transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none",
      },
      highlight: {
        true: "data-[active=true]:before:content-[''] data-[active=true]:before:bg-fd-primary data-[active=true]:before:absolute data-[active=true]:before:w-px data-[active=true]:before:inset-y-2.5 data-[active=true]:before:start-2.5",
      },
    },
  },
);

function getItemOffset(depth: number) {
  return `calc(${2 + 3 * depth} * var(--spacing))`;
}

export interface SidebarProps extends ComponentProps<"aside"> {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: ReactNode;
  footer?: ReactNode;
}

export type SidebarProviderProps = Omit<
  Base.SidebarProviderProps,
  "collapsible"
>;

export const { useSidebar } = Base;

export function SidebarProvider(props: SidebarProviderProps) {
  return <Base.SidebarProvider {...props} collapsible={false} />;
}

export function Sidebar({ footer, banner, components, ...rest }: SidebarProps) {
  const { menuItems } = useFluxLayout();

  return (
    <SidebarContent {...rest}>
      <div className="flex flex-col gap-3 p-4 pb-2 empty:hidden">{banner}</div>
      <div className="flex flex-col p-4">
        {menuItems
          .filter((v) => v.type !== "icon")
          .map((item, i, list) => (
            <SidebarLinkItem
              key={i}
              item={item}
              className={cn(i === list.length - 1 && "mb-4")}
            />
          ))}
        <SidebarPageTree {...components} />
      </div>
      {footer}
    </SidebarContent>
  );
}

export function SidebarTrigger(props: ComponentProps<"button">) {
  const { open, setOpen } = useSidebar();

  return (
    <button
      type="button"
      aria-label={
        open
          ? t("Close Sidebar", { note: "aria-label" })
          : t("Open Sidebar", { note: "aria-label" })
      }
      aria-expanded={open}
      aria-controls="nd-sidebar"
      onClick={() => setOpen((prev) => !prev)}
      {...props}
    >
      {/* the visible icon waits for the other to leave */}
      <span className="grid *:col-start-1 *:row-start-1 *:transition-[translate,opacity] *:duration-200 *:ease-[ease-out] motion-reduce:*:transition-none">
        <SidebarIcon
          className={open ? "translate-y-full opacity-0" : "delay-200"}
        />
        <XIcon className={open ? "delay-200" : "translate-y-full opacity-0"} />
      </span>
    </button>
  );
}

function SidebarContent({
  ref: refProp,
  className,
  children,
  ...props
}: ComponentProps<"aside">) {
  const ref = useRef<HTMLElement>(null);
  const { open, setOpen } = useSidebar();

  return (
    // the navigation panel holds the trigger, it stays usable and above the sidebar
    <Dialog
      open={open}
      onOpenChange={setOpen}
      persistentElements={[NAVIGATION_PANEL]}
    >
      <DialogContent
        inline
        keepMounted
        aria-label={t("Sidebar", { note: "aria-label" })}
        className="group/flux-sidebar fixed inset-0 z-30 m-0 size-full max-h-none max-w-none border-0 p-0 py-10 shadow-none backdrop-blur-md bg-fd-background/60 transition-opacity duration-300 ease-[ease] data-starting-style:opacity-0 data-ending-style:opacity-0"
        onClick={() => setOpen(false)}
      >
        <div className="absolute top-0 min-h-0 inset-x-0 bottom-26 overflow-y-auto fd-scroll-container py-16 mask-[linear-gradient(to_bottom,transparent,white_--spacing(14),white_calc(100%---spacing(14)),transparent)] transition-[translate,opacity] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none lg:text-sm group-data-starting-style/flux-sidebar:translate-y-[80%] group-data-starting-style/flux-sidebar:opacity-0 group-data-ending-style/flux-sidebar:translate-y-[80%] group-data-ending-style/flux-sidebar:opacity-0">
          <aside
            id="nd-sidebar"
            ref={mergeRefs(ref, refProp)}
            className={cn("mx-auto sm:max-w-[400px]", className)}
            onClick={(e) => e.stopPropagation()}
            {...props}
          >
            {children}
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SidebarFolder(props: ComponentProps<typeof Base.SidebarFolder>) {
  return <Base.SidebarFolder {...props} />;
}

function SidebarSeparator({
  className,
  style,
  children,
  ...props
}: ComponentProps<"p">) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarSeparator
      className={cn(
        "inline-flex items-center gap-2 mb-1.5 px-2 mt-6 empty:mb-0 [&_svg]:size-4 [&_svg]:shrink-0",
        depth === 0 && "first:mt-0",
        className,
      )}
      style={{
        paddingInlineStart: getItemOffset(depth),
        ...style,
      }}
      {...props}
    >
      {children}
    </Base.SidebarSeparator>
  );
}

function SidebarItem({
  className,
  style,
  children,
  ...props
}: ComponentProps<typeof Base.SidebarItem>) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarItem
      className={cn(
        itemVariants({ variant: "link", highlight: depth >= 1 }),
        className,
      )}
      style={{
        paddingInlineStart: getItemOffset(depth),
        ...style,
      }}
      {...props}
    >
      {children}
    </Base.SidebarItem>
  );
}

function SidebarFolderTrigger({
  className,
  style,
  ...props
}: ComponentProps<typeof Base.SidebarFolderTrigger>) {
  const { depth, collapsible } = Base.useFolder()!;

  return (
    <Base.SidebarFolderTrigger
      className={(state) =>
        cn(
          itemVariants({ variant: collapsible ? "button" : null }),
          "w-full",
          typeof className === "function" ? className(state) : className,
        )
      }
      style={{
        paddingInlineStart: getItemOffset(depth - 1),
        ...style,
      }}
      {...props}
    >
      {props.children}
    </Base.SidebarFolderTrigger>
  );
}

function SidebarFolderLink({
  className,
  style,
  ...props
}: ComponentProps<typeof Base.SidebarFolderLink>) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarFolderLink
      className={cn(
        itemVariants({ variant: "link", highlight: depth > 1 }),
        "w-full",
        className,
      )}
      style={{
        paddingInlineStart: getItemOffset(depth - 1),
        ...style,
      }}
      {...props}
    >
      {props.children}
    </Base.SidebarFolderLink>
  );
}

function SidebarFolderContent({
  className,
  children,
  ...props
}: ComponentProps<typeof Base.SidebarFolderContent>) {
  const depth = Base.useFolderDepth();
  const { open } = Base.useFolder()!;

  return (
    <Base.SidebarFolderContent
      className={(state) =>
        cn(
          "relative",
          depth === 1 &&
            "before:content-[''] before:absolute before:w-px before:inset-y-1 before:bg-fd-border before:start-2.5",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    >
      <div
        className={cn(
          "transition-opacity duration-300 ease-[ease] starting:opacity-0",
          !open && "opacity-0",
        )}
      >
        {children}
      </div>
    </Base.SidebarFolderContent>
  );
}

const SidebarPageTree = createPageTreeRenderer({
  SidebarFolder,
  SidebarFolderContent,
  SidebarSeparator,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
});

const SidebarLinkItem = createLinkItemRenderer({
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
});
