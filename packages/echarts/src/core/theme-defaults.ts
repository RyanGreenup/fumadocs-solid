/**
 * Colors a chart needs as concrete CSS color values (canvas cannot resolve
 *  var() references, so custom properties must be resolved first; see
 *  createResolvedCssVars).
 */
export interface EchartTooltipColors {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
}

export interface EchartTheme {
  /** Ordered series color cycle. */
  palette: readonly string[];
  /** Named color lookup used by resolveColor (e.g. color="blue"). */
  colorMap: Readonly<Record<string, string>>;
  axisLineColor: string;
  splitLineColor: string;
  /** Axis labels, axis names and legend text. */
  textColor: string;
  tooltip: EchartTooltipColors;
}

/**
 * Functional fallbacks, used where the design-system tokens are not
 *  defined (no stylesheet loaded, or outside a browser).
 */
export const DEFAULT_ECHART_THEME: EchartTheme = {
  axisLineColor: "#e5e7eb",
  colorMap: {
    amber: "#f59e0b",
    blue: "#3b82f6",
    cyan: "#06b6d4",
    gray: "#9ca3af",
    grayLight: "#ebedf0",
    green: "#10b981",
    red: "#ef4444",
    violet: "#8b5cf6",
  },
  palette: ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#06b6d4", "#ef4444"],
  splitLineColor: "#f3f4f6",
  textColor: "#6b7280",
  tooltip: {
    backgroundColor: "#ffffff",
    borderColor: "#e5e7eb",
    textColor: "#374151",
  },
};
