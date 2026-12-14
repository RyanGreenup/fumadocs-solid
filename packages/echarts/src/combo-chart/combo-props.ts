import { omit } from "solid-js";

import type { PickedWithDefaults } from "../helpers/pick-defaults";
import type { ComboDefaults } from "./constants";
import type { ComboChartProps } from "./types";

import { pickWithDefaults } from "../helpers/pick-defaults";
import { COMBO_DEFAULTS, COMBO_SPLIT_KEYS } from "./constants";

type ComboSplitKey = (typeof COMBO_SPLIT_KEYS)[number];

/** The props the combo chart reads itself, with defaults filled in. */
type ComboLocalProps = PickedWithDefaults<
  ComboChartProps,
  ComboSplitKey,
  ComboDefaults
>;

/** The props that are passed on to `Echart`. */
type ComboRestProps = Omit<ComboChartProps, ComboSplitKey>;

/** The result of splitting the combo chart props. */
interface ComboSplitProps {
  local: ComboLocalProps;
  rest: ComboRestProps;
}

/**
 * Splits the combo chart props into the ones the chart reads itself (with
 * defaults, each one a reactive getter) and the rest.
 */
function splitComboProps(props: ComboChartProps): ComboSplitProps {
  const local = pickWithDefaults(props, COMBO_SPLIT_KEYS, COMBO_DEFAULTS);
  const rest = omit(props, ...COMBO_SPLIT_KEYS);
  return { local, rest };
}

export { splitComboProps };
export type { ComboLocalProps, ComboRestProps, ComboSplitProps };
