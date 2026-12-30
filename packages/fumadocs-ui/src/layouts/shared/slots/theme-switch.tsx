import type { ComponentProps, JSX } from "@solidjs/web";

import { Airplay, Moon, Sun } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { createSignal, For, omit, onSettled, Show } from "solid-js";

import { setColorScheme, useTheme } from "@/provider/color-scheme";
import { cn } from "@/utils/cn";
import { cva } from "@/utils/cva";
import { t } from "@/utils/t";

const itemVariants = cva("size-6.5 p-1.5 text-fd-muted-foreground", {
  variants: {
    active: {
      true: "bg-fd-accent text-fd-accent-foreground",
      false: "text-fd-muted-foreground",
    },
  },
});

const themes = [
  ["light", Sun, t("Light", { note: "aria-label" })],
  ["dark", Moon, t("Dark", { note: "aria-label" })],
  ["system", Airplay, t("System", { note: "aria-label" })],
] as const;

export interface ThemeSwitchProps extends ComponentProps<"div"> {
  mode?: "light-dark" | "light-dark-system";
}

/** Switches between light and dark mode, or also to the mode of the system. */
export function ThemeSwitch(props: ThemeSwitchProps): JSX.Element {
  const theme = useTheme();
  const [mounted, setMounted] = createSignal(false);
  onSettled(() => {
    setMounted(true);
  });
  const container = (): string =>
    cn(
      "inline-flex items-center rounded-full border p-1 overflow-hidden *:rounded-full",
      props.class,
    );

  const rest = omit(props, "mode", "children");
  return (
    <Show
      when={props.mode === "light-dark-system"}
      fallback={
        <Button
          class={container()}
          aria-label={t("Toggle Theme", { note: "aria-label" })}
          onClick={() => {
            setColorScheme(theme.resolvedTheme === "light" ? "dark" : "light");
          }}
          data-theme-toggle=""
        >
          <Sun
            fill="currentColor"
            class={itemVariants({
              active: mounted() && theme.resolvedTheme === "light",
            })}
          />
          <Moon
            fill="currentColor"
            class={itemVariants({
              active: mounted() && theme.resolvedTheme === "dark",
            })}
          />
        </Button>
      }
    >
      <div {...rest} class={container()} data-theme-toggle="">
        <For each={themes}>
          {([key, Icon, label]) => (
            <Button
              aria-label={label}
              aria-pressed={mounted() && theme.theme === key ? "true" : "false"}
              class={itemVariants({ active: mounted() && theme.theme === key })}
              onClick={() => {
                setColorScheme(key);
              }}
            >
              <Icon class="size-full" fill="currentColor" />
            </Button>
          )}
        </For>
      </div>
    </Show>
  );
}
