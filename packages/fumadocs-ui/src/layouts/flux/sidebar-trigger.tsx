import type { ComponentProps, JSX } from "@solidjs/web";

import { SidebarIcon, XIcon } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";

import { useSidebar } from "@/components/sidebar/base";
import { definedStyle } from "@/utils/defined-style";
import { t } from "@/utils/t";

/** The button that opens and closes the sidebar. */
function SidebarTrigger(props: ComponentProps<"button">): JSX.Element {
  const sidebar = useSidebar();
  return (
    <Button
      aria-label={
        sidebar.open
          ? t("Close Sidebar", { note: "aria-label" })
          : t("Open Sidebar", { note: "aria-label" })
      }
      aria-expanded={sidebar.open ? "true" : "false"}
      aria-controls="nd-sidebar"
      onClick={() => sidebar.setOpen(!sidebar.open)}
      {...props}
      type={
        props.type === "submit" || props.type === "reset"
          ? props.type
          : "button"
      }
      disabled={props.disabled === "" || props.disabled}
      style={definedStyle(props.style)}
    >
      <span class="grid *:col-start-1 *:row-start-1 *:transition-[translate,opacity] *:duration-200 *:ease-[ease-out] motion-reduce:*:transition-none">
        <SidebarIcon
          class={sidebar.open ? "translate-y-full opacity-0" : "delay-200"}
        />
        <XIcon
          class={sidebar.open ? "delay-200" : "translate-y-full opacity-0"}
        />
      </span>
    </Button>
  );
}

export { SidebarTrigger };
