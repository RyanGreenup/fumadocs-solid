# @ryangreenup/echarts

SolidJS chart components on tree-shaken ECharts v6 (canvas), themed from
design-system tokens.

- `Chart`: generic chart selected with a `type` discriminator
- `BarChart`, `LineChart`, `AreaChart`, `ComboChart`, `DonutChart`
- `SparkAreaChart`, `SparkLineChart`, `SparkBarChart`
- `Echart`: the low-level host that owns instance lifecycle, resize
  (ResizeObserver), reactive `setOption` updates, and Solid-rendered tooltips

## Requirements

SolidJS 2: `solid-js` and `@solidjs/web` `^2.0.0` are peer dependencies. ECharts
6 is a regular dependency, so applications do not install or import it; the
ECharts types that appear in props (`EChartsOption`, `ECharts`, `SetOptionOpts`)
are re-exported from this package.

## Usage

Charts map row fields directly to visual channels, with a Seaborn-style `data`,
`x`, `y` and `color` vocabulary. Tidy data is preferred:

```tsx
import { BarChart } from "@ryangreenup/echarts";

export function Sales() {
  const data = [
    { amount: 12, metric: "Sales", month: "Jan" },
    { amount: 3, metric: "Returns", month: "Jan" },
  ];
  return (
    <div style={{ height: "320px" }}>
      <BarChart
        data={data}
        x="month"
        y={{ field: "amount", label: "Amount" }}
        color="metric"
        valueFormatter={(value) => `$${value}`}
        onValueChange={(event) => console.log(event)}
      />
    </div>
  );
}
```

Wide data works by passing several measure fields:

```tsx
<BarChart data={rows} x="month" y={["sales", "returns"]} />
```

Mixed charts share the x channel and declare their marks as layers:

```tsx
<Chart
  type="combo"
  data={rows}
  x="month"
  layers={[
    { type: "bar", y: "revenue" },
    { type: "line", y: "margin", axis: "right" },
  ]}
/>
```

A layer is drawn as `bar`, `line` or `area` (a filled line). It can take several
`y` fields, or one `y` field split into series by a `color` field, and its own
`colors` and `valueFormatter`. The chart has two value axes at most: the bar
layers share the left one, and the line and area layers move together to the
right one when any of them sets `axis: "right"`. Axis options (`yAxisLabel`,
`yAxisWidth`, `showYAxis`) come from the first layer of each group.

Pie and donut charts use `color` for slice categories and `size` for values. The
library does not aggregate observations; prepare aggregated rows before passing
them to a chart. Use `optionTransform` for native ECharts capabilities outside
the semantic API.

Charts fill their parent, so the parent needs a height. Set `style` or `class`
on the chart to size it another way.

## Selection

`onValueChange` reports the clicked data point as
`{ row, dataIndex, series, mark }`, where `row` is the source row from `data`
(for tidy data too) and `mark` is the mark of the clicked series, and reports
`undefined` when the selection clears. Bar, combo and donut charts clear the
selection on a second click of the same point. The handler can be set or
replaced after the chart has mounted.

## Tooltips

The cartesian and spark charts format their tooltip with the first of these that
is set:

1. `customTooltip`: a Solid component, rendered into the tooltip with
   `{ active, label, payload }` props.
2. `tooltipFormatter`: a native ECharts formatter. It receives
   `EchartTooltipParams` (one data point, or one per series for an axis tooltip)
   and returns markup or DOM nodes.
3. `valueFormatter`: formats each value; it is also used for the value axis.

With none of them, tooltip values get thousands separators and at most two
decimals (`formatTooltipValue`). In a combo chart a layer's `valueFormatter`
applies to that layer's series. `DonutChart` takes `valueFormatter` and
`tooltipCallback` only.

## Theming

With no setup, a chart reads its colors from the design-system tokens on the
root element and follows theme switches (`data-theme`) and the color scheme:

| Chart part                  | Token                      |
| --------------------------- | -------------------------- |
| Series palette              | `--chart-1` to `--chart-5` |
| Axis line, grid lines       | `--border`                 |
| Axis labels and legend text | `--muted-foreground`       |
| Tooltip background          | `--popover`                |
| Tooltip text                | `--popover-foreground`     |
| Tooltip border              | `--border`                 |

Canvas cannot read `var()` references, and ECharts does not parse `oklch()`, so
the tokens are resolved and converted to hex (`cssColorToHex`). A token that is
not defined falls back to `DEFAULT_ECHART_THEME`.

To override the theme for a subtree, pass one through `EchartThemeProvider`:

```tsx
import {
  buildTokenTheme,
  createResolvedCssVars,
  EchartThemeProvider,
  LineChart,
  useTokenTheme,
} from "@ryangreenup/echarts";

export function BrandChart(props: { data: Record<string, unknown>[] }) {
  const tokens = useTokenTheme();
  return (
    <EchartThemeProvider
      theme={() => ({ ...tokens(), palette: ["#0ea5e9", "#f97316"] })}
    >
      <LineChart data={props.data} x="month" y={["sales"]} />
    </EchartThemeProvider>
  );
}
```

`createResolvedCssVars` and `buildTokenTheme` are exported for building a theme
from other custom properties. Per chart, the `colors` prop takes named shades
(`NAMED_COLORS`) or hex, rgb and hsl colors.

## Origin

The package was ported from the `@rs/echarts` package (`packages/zeug/echarts`
in the-monorepo) and is maintained here: it follows the same lint and TypeScript
settings as the other `@rs/ui-*` packages. It differs from that source in these
ways:

- The default theme comes from the design-system tokens (`core/token-theme.ts`,
  `core/color-to-hex.ts`); the source was headless with fixed fallback colors.
- `EchartTheme` has a `textColor`, applied to axis labels, axis names and legend
  text (`core/theme-text.ts`), which otherwise stay a fixed gray in dark mode.
- `createResolvedCssVars` also reacts to `data-theme` and `style` changes on the
  root element, not only `class`.
- The chart host is `height: 100%`. In the source it had no height and relied on
  a styled wrapper, so a bare chart rendered zero pixels tall.
- Callback props are typed with ECharts' own types (`EchartTooltipParams`,
  `EchartTooltipFormatter`, `EchartSeriesClickEvent`); the source used `any`.
- `tooltipFormatter` and `valueFormatter` apply to the tooltip of every chart
  that takes them, and combo layers support `area`, `color` and per-layer
  `colors`.
- The DOM visualizations moved to `@rs/ui-data-viz`.

## Vendoring

This copy is vendored from `@rs/ui-echarts` (`packages/ui/echarts` in the
component-libraries monorepo). It differs from that copy only in its package
name and build setup, and `createResolvedCssVars` also watches
`data-color-scheme`, the attribute the docs site switches dark mode with. Copy
later changes across by hand.

## Scripts

- `pnpm run build`: bundle with tsdown
- `pnpm run test`: run the browser tests with Vitest
