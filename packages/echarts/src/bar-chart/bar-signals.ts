import { createSignal } from "solid-js";

import type { BarChartSignals } from "./types";

/** Creates the legend and bar selection signals that drive highlighting and `onValueChange`. */
export function createBarChartSignals(): BarChartSignals {
  const [activeLegend, setActiveLegend] = createSignal<string | undefined>();
  const [activeBar, setActiveBar] = createSignal<
    { dataIndex: number; seriesName: string } | undefined
  >();
  return {
    activeBar,
    activeLegend,
    setActiveBar: (value) => {
      setActiveBar(value);
    },
    setActiveLegend: (value) => {
      setActiveLegend(value);
    },
  };
}
