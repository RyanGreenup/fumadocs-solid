import { BarChart, CustomChart, LineChart, PieChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";

// The chart types and components this package draws with
const ECHARTS_MODULES = [
  BarChart,
  CustomChart,
  LineChart,
  PieChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  CanvasRenderer,
];

/**
 * Registers the tree-shaken ECharts modules. ECharts ignores a module it
 * already has, so every host can call this before it creates an instance.
 */
function registerEchartsModules(): void {
  use(ECHARTS_MODULES);
}

export { registerEchartsModules };
export { init as initEcharts } from "echarts/core";
