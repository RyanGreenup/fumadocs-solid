import type { JSX } from "@solidjs/web";

import { Languages } from "@lucide/solid";
import { createMemo, Show } from "solid-js";

import { cn } from "@/utils/cn";

import type { SidebarProps } from "./slots/sidebar";

import { useNotebookLayout } from "./context";
import { SidebarIconLinks } from "./sidebar-icon-links";
import { SidebarSection } from "./sidebar-parts";

/** The section below the page tree. */
function SidebarFooter(props: Pick<SidebarProps, "footer">): JSX.Element {
  const layout = useNotebookLayout();
  const icons = createMemo(() =>
    layout.menuItems.filter((item) => item.type === "icon"),
  );
  return (
    <SidebarSection
      content={props.footer}
      class={cn(
        "hidden flex-row text-fd-muted-foreground items-center border-t px-4 py-2.5",
        icons().length > 0 && "max-lg:flex",
      )}
    >
      <SidebarIconLinks items={icons()} />
    </SidebarSection>
  );
}

/** The section below the page tree in the drawer, with the language and theme buttons. */
function DrawerFooter(props: Pick<SidebarProps, "footer">): JSX.Element {
  const layout = useNotebookLayout();
  const { slots } = layout;
  const icons = createMemo(() =>
    layout.menuItems.filter((item) => item.type === "icon"),
  );
  return (
    <SidebarSection
      content={props.footer}
      class={cn(
        "hidden flex-row text-fd-muted-foreground items-center border-t p-4 pt-2 justify-end",
        (slots.languageSelect !== false || slots.themeSwitch !== false) &&
          "flex",
        icons().length > 0 && "max-lg:flex",
      )}
    >
      <SidebarIconLinks items={icons()} mobile />
      <Show when={slots.languageSelect} keyed>
        {(languageSelect) => (
          <languageSelect.root>
            <Languages class="size-4.5 text-fd-muted-foreground" />
          </languageSelect.root>
        )}
      </Show>
      <Show when={slots.themeSwitch} keyed>
        {(ThemeSwitch) => <ThemeSwitch />}
      </Show>
    </SidebarSection>
  );
}

export { DrawerFooter, SidebarFooter };
