import type { ColorScheme } from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

import { COLOR_SCHEME_GRADIENTS } from "@ryangreenup/echarts";
import { Show } from "solid-js";

import type { SelectOption } from "./ui/select";

import { Select } from "./ui/select";

type SchemeOption = SelectOption<ColorScheme>;

interface ColorSchemeSelectProps {
  /** A diff profile has its own two schemes. */
  isDiff: boolean;
  value: ColorScheme;
  onChange: (scheme: ColorScheme) => void;
}

const PROFILE_SCHEMES: SchemeOption[] = [
  { label: "By package name", value: "packageBased" },
  { label: "By value", value: "valueBased" },
];

const DIFF_SCHEMES: SchemeOption[] = [
  { label: "Default (green to red)", value: "default" },
  { label: "Color blind (blue to red)", value: "diffColorBlind" },
];

/**
 * Picks how the bars are colored. The choices depend on whether the profile
 * is a diff.
 *
 * @param props - The current scheme and the change handler.
 * @returns The select.
 */
const ColorSchemeSelect = (props: ColorSchemeSelectProps): JSX.Element => (
  <Select
    aria-label="Color scheme"
    class="w-52"
    options={props.isDiff ? DIFF_SCHEMES : PROFILE_SCHEMES}
    value={props.value}
    onChange={(scheme) => {
      props.onChange(scheme);
    }}
  />
);

const isDiffScheme = (scheme: ColorScheme): boolean =>
  scheme === "default" || scheme === "diffColorBlind";

/**
 * A preview of the color scheme. A diff scheme is a scale, so its ends are
 * labeled.
 *
 * @param props - The scheme.
 * @returns The legend.
 */
const ColorLegend = (props: { scheme: ColorScheme }): JSX.Element => (
  <span
    class="flex items-center gap-1 text-xs text-fd-muted-foreground"
    data-slot="flamegraph-legend"
  >
    <Show when={isDiffScheme(props.scheme)}>-100% (removed)</Show>
    <span
      aria-hidden="true"
      class="h-2 w-11 rounded-sm"
      style={{ background: COLOR_SCHEME_GRADIENTS[props.scheme] }}
    />
    <Show when={isDiffScheme(props.scheme)}>+100% (added)</Show>
  </span>
);

export { ColorLegend, ColorSchemeSelect };
