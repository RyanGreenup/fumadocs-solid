import type { ComponentProps } from "@solidjs/web";

import * as Base from "@/components/sidebar/base";
import { cn } from "@/utils/cn";
import { cva } from "@/utils/cva";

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

function itemStyle(depth: number, style: ComponentProps<"p">["style"]) {
  const offset = `calc(${2 + 3 * depth} * var(--spacing))`;
  return typeof style === "string"
    ? `padding-inline-start:${offset};${style}`
    : { "padding-inline-start": offset, ...style };
}

function SidebarSeparator(props: ComponentProps<"p">) {
  const depth = Base.useFolderDepth();
  return (
    <Base.SidebarSeparator
      {...props}
      class={cn(
        "inline-flex items-center gap-2 mb-1.5 px-2 mt-6 empty:mb-0 [&_svg]:size-4 [&_svg]:shrink-0",
        depth === 0 && "first:mt-0",
        props.class,
      )}
      style={itemStyle(depth, props.style)}
    />
  );
}

function SidebarItem(props: ComponentProps<typeof Base.SidebarItem>) {
  const depth = Base.useFolderDepth();
  return (
    <Base.SidebarItem
      {...props}
      class={cn(
        itemVariants({ variant: "link", highlight: depth >= 1 }),
        props.class,
      )}
      style={itemStyle(depth, props.style)}
    />
  );
}

function SidebarFolderTrigger(
  props: ComponentProps<typeof Base.SidebarFolderTrigger>,
) {
  const folder = Base.useFolder()!;
  return (
    <Base.SidebarFolderTrigger
      {...props}
      class={(state) =>
        cn(
          itemVariants({ variant: folder.collapsible ? "button" : null }),
          "w-full",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
      style={(state) =>
        itemStyle(
          folder.depth - 1,
          typeof props.style === "function" ? props.style(state) : props.style,
        )
      }
    />
  );
}

function SidebarFolderLink(
  props: ComponentProps<typeof Base.SidebarFolderLink>,
) {
  const depth = Base.useFolderDepth();
  return (
    <Base.SidebarFolderLink
      {...props}
      class={cn(
        itemVariants({ variant: "link", highlight: depth > 1 }),
        "w-full",
        props.class,
      )}
      style={itemStyle(depth - 1, props.style)}
    />
  );
}

export function FolderContent(
  props: ComponentProps<typeof Base.SidebarFolderContent>,
) {
  const depth = Base.useFolderDepth();
  return (
    <Base.SidebarFolderContent
      {...props}
      class={(state) =>
        cn(
          "relative",
          depth === 1 &&
            "before:content-[''] before:absolute before:w-px before:inset-y-1 before:bg-fd-border before:start-2.5",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

export const sidebarItems = {
  SidebarFolder: Base.SidebarFolder,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  SidebarSeparator,
};
