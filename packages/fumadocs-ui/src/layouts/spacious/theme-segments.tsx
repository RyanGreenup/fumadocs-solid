import type { JSX } from "@solidjs/web";

import { MonitorIcon, SunIcon, MoonIcon } from "@lucide/solid";
import { MenuRadioGroup, MenuRadioItem } from "@ui-sdk/solid/menu";
import { createMemo, Show, For } from "solid-js";

import { useTheme, setColorScheme } from "@/provider/color-scheme";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

const themes = [
  // the angle each icon turns in from when picked
  ["system", MonitorIcon, "0deg"],
  ["light", SunIcon, "-90deg"],
  ["dark", MoonIcon, "40deg"],
] as const;

/** Turns the icon of a theme in when it is picked. */
function onPick(e: { currentTarget: HTMLElement }, turn: string): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  e.currentTarget.firstElementChild?.animate(
    [
      { rotate: turn, scale: 0.6 },
      { rotate: "0deg", scale: 1 },
    ],
    { duration: 520, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  );
}

/** The control that switches between the themes. */
function ThemeSegments(): JSX.Element {
  const theme = useTheme();
  const labels = {
    light: t("Light", { note: "aria-label" }),
    dark: t("Dark", { note: "aria-label" }),
    system: t("System", { note: "aria-label" }),
  };
  const index = createMemo(() =>
    themes.findIndex(([key]) => key === theme.theme),
  );

  return (
    <MenuRadioGroup
      value={theme.theme}
      onValueChange={(value: string) => {
        const picked = themes.find(([key]) => key === value);
        if (picked) {
          setColorScheme(picked[0]);
        }
      }}
      aria-label={t("Toggle Theme", { note: "aria-label" })}
      class="relative flex rounded-full border bg-fd-secondary p-0.5"
    >
      <Show when={index() !== -1}>
        <span
          aria-hidden="true"
          class="absolute top-0.5 start-0.5 size-7 rounded-full bg-fd-background shadow-sm ring-1 ring-fd-border translate-x-[calc(var(--index)*100%)] rtl:-translate-x-[calc(var(--index)*100%)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ "--index": index() }}
        />
      </Show>
      <For each={themes}>
        {([key, Icon, turn]) => (
          <MenuRadioItem
            value={key}
            aria-label={labels[key]}
            class={cn(
              "relative flex items-center justify-center size-7 rounded-full outline-hidden transition-colors duration-150 hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring data-highlighted:text-fd-foreground [&_svg]:size-3.5",
              key === theme.theme
                ? "text-fd-foreground"
                : "text-fd-muted-foreground data-highlighted:bg-fd-accent",
            )}
            onClick={(e) => {
              onPick(e, turn);
            }}
          >
            <Icon />
          </MenuRadioItem>
        )}
      </For>
    </MenuRadioGroup>
  );
}

export { ThemeSegments };
