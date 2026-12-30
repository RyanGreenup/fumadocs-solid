import type { ComponentProps, JSX } from "@solidjs/web";

import {
  useFolderDepth,
  SidebarSeparator as BaseSidebarSeparator,
  SidebarItem as BaseSidebarItem,
  SidebarFolderTrigger as BaseSidebarFolderTrigger,
  useFolder,
  SidebarFolderLink as BaseSidebarFolderLink,
  SidebarFolderContent,
  SidebarFolder as BaseSidebarFolder,
} from "@/components/sidebar/base";
import { cn } from "@/utils/cn";
import { cva } from "@/utils/cva";
import { present } from "@/utils/present";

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

function itemStyle(
  depth: number,
  style: ComponentProps<"p">["style"],
): string | JSX.CSSProperties {
  const offset = `calc(${2 + 3 * depth} * var(--spacing))`;
  return typeof style === "string"
    ? `padding-inline-start:${offset};${style}`
    : { "padding-inline-start": offset, ...style };
}

/** A heading between groups of the page tree. */
function SidebarSeparator(props: ComponentProps<"p">): JSX.Element {
  const depth = useFolderDepth();
  return (
    <BaseSidebarSeparator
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

/** A link to a page, indented by its depth. */
function SidebarItem(
  props: ComponentProps<typeof BaseSidebarItem>,
): JSX.Element {
  const depth = useFolderDepth();
  return (
    <BaseSidebarItem
      {...props}
      class={cn(
        itemVariants({ variant: "link", highlight: depth >= 1 }),
        props.class,
      )}
      style={itemStyle(depth, props.style)}
    />
  );
}

/** The button that opens a folder. */
function SidebarFolderTrigger(
  props: ComponentProps<typeof BaseSidebarFolderTrigger>,
): JSX.Element {
  const folder = present(useFolder(), "<SidebarFolder /> around its trigger");
  return (
    <BaseSidebarFolderTrigger
      {...props}
      class={(state) =>
        cn(
          itemVariants({ variant: folder.collapsible ? "button" : undefined }),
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

/** The link of a folder with an index page. */
function SidebarFolderLink(
  props: ComponentProps<typeof BaseSidebarFolderLink>,
): JSX.Element {
  const depth = useFolderDepth();
  return (
    <BaseSidebarFolderLink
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

/** The pages inside a folder, beside a line at the first level. */
export function FolderContent(
  props: ComponentProps<typeof SidebarFolderContent>,
): JSX.Element {
  const depth = useFolderDepth();
  return (
    <SidebarFolderContent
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

/** The styled parts of the page tree, shared by the layouts. */
export const sidebarItems = {
  SidebarFolder: BaseSidebarFolder,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  SidebarSeparator,
};
