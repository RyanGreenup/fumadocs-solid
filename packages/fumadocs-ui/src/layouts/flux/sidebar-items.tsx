import type { ComponentProps, JSX } from "@solidjs/web";

import type { SidebarFolderContent as BaseFolderContent } from "@/components/sidebar/base";

import { useFolder } from "@/components/sidebar/base";
import { createLinkItemRenderer } from "@/components/sidebar/link-item";
import { createPageTreeRenderer } from "@/components/sidebar/page-tree";
import {
  FolderContent,
  sidebarItems,
} from "@/layouts/notebook/slots/sidebar-items";
import { cn } from "@/utils/cn";
import { present } from "@/utils/present";

function SidebarFolderContent(
  props: ComponentProps<typeof BaseFolderContent>,
): JSX.Element {
  const folder = present(useFolder(), "<SidebarFolder /> around its content");
  return (
    <FolderContent {...props}>
      <div
        class={cn(
          "transition-opacity duration-300 ease-[ease] starting:opacity-0",
          !folder.open && "opacity-0",
        )}
      >
        {props.children}
      </div>
    </FolderContent>
  );
}

const components = { ...sidebarItems, SidebarFolderContent };

/** The page tree in the sidebar. */
const SidebarPageTree = createPageTreeRenderer(components);

/** A link of the layout in the sidebar. */
const SidebarLinkItem = createLinkItemRenderer(components);

export { SidebarLinkItem, SidebarPageTree };
