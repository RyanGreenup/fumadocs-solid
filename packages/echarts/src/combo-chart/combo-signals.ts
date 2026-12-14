import { createSignal } from "solid-js";

/** The selected legend entry and the selected point, with their setters. */
interface ComboSignals {
  activeLegend: () => string | undefined;
  setActiveLegend: (val: string | undefined) => void;
  activePoint: () => { seriesName: string; dataIndex: number } | undefined;
  setActivePoint: (
    val: { seriesName: string; dataIndex: number } | undefined,
  ) => void;
}

/** Creates the legend and point selection signals; both start unselected. */
function createComboSignals(): ComboSignals {
  const [activeLegend, setActiveLegendRaw] = createSignal<string | undefined>();
  const [activePoint, setActivePointRaw] = createSignal<
    { seriesName: string; dataIndex: number } | undefined
  >();
  return {
    activeLegend,
    activePoint,
    setActiveLegend: (val): void => {
      setActiveLegendRaw(val);
    },
    setActivePoint: (val): void => {
      setActivePointRaw(val);
    },
  };
}

export { createComboSignals };
export type { ComboSignals };
