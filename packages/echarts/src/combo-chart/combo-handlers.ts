import type { ComboEventHandlers } from "./combo-chart-handler-builders";
import type { ComboColorMaps } from "./combo-color-maps";
import type { ComboSignals } from "./combo-signals";
import type { ComboChartEventProps, TooltipProps } from "./types";

import { buildComboEventHandlers } from "./combo-chart-handler-builders";

interface ComboHandlerLocal {
  data: Record<string, unknown>[];
  index: string;
  onValueChange?: (value?: ComboChartEventProps) => void;
  tooltipCallback?: (props: TooltipProps) => void;
}

function buildComboClearSelection(
  signals: ComboSignals,
  onValueChange: () => ((value?: ComboChartEventProps) => void) | undefined,
): () => void {
  return (): void => {
    signals.setActiveLegend(undefined);
    signals.setActivePoint(undefined);
    onValueChange()?.();
  };
}

/** The chart event handlers plus the function that clears the current selection. */
interface ComboHandlersAndSelection extends ComboEventHandlers {
  clearSelection: () => void;
}

/** Wires the selection signals, the color maps and the user callbacks into the chart event handlers. */
function buildComboHandlersAndSelection(
  signals: ComboSignals,
  colorMaps: ComboColorMaps,
  local: ComboHandlerLocal,
): ComboHandlersAndSelection {
  const clearSelection = buildComboClearSelection(
    signals,
    () => local.onValueChange,
  );
  const handlers = buildComboEventHandlers({
    activeLegend: signals.activeLegend,
    activePoint: signals.activePoint,
    clearSelection,
    colorMaps,
    // Getters: a handler reads the rows and the index when its event fires
    get data() {
      return local.data;
    },
    get index() {
      return local.index;
    },

    onValueChange: () => local.onValueChange,
    setActiveLegend: signals.setActiveLegend,
    setActivePoint: signals.setActivePoint,

    tooltipCallback: () => local.tooltipCallback,
  });
  return { clearSelection, ...handlers };
}

export { buildComboHandlersAndSelection };
export type { ComboHandlersAndSelection };
