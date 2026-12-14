import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

import type { ECharts } from "../src";

import { BarChart, Chart, DEFAULT_ECHART_THEME } from "../src";

vi.setConfig({ testTimeout: 5000 });

const DATA = [
  { month: "Jan", returns: 4, sales: 10 },
  { month: "Feb", returns: 6, sales: 20 },
  { month: "Mar", returns: 5, sales: 15 },
];

const TIDY_DATA = [
  { amount: 10, metric: "Sales", month: "Jan" },
  { amount: 4, metric: "Returns", month: "Jan" },
  { amount: 20, metric: "Sales", month: "Feb" },
  { amount: 6, metric: "Returns", month: "Feb" },
];

interface Captured {
  instance: ECharts | undefined;
}

/** Read a value out of the untyped option that ECharts hands back. */
function readOption(
  captured: Captured,
  path: readonly (string | number)[],
): unknown {
  let value: unknown = captured.instance?.getOption();
  for (const key of path) {
    value =
      typeof value === "object" && value !== null
        ? Reflect.get(value, key)
        : undefined;
  }
  return value;
}

describe("bar chart", () => {
  it("initializes an echarts instance, renders a canvas, and disposes on unmount", async () => {
    const captured: Captured = { instance: undefined };
    const { container, unmount } = render(() => (
      <div style={{ height: "300px", width: "400px" }}>
        <BarChart
          data={DATA}
          x="month"
          y={["sales", "returns"]}
          onInit={(inst) => {
            captured.instance = inst;
          }}
        />
      </div>
    ));

    // The chart fills its sized parent
    await vi.waitFor(() => {
      expect(
        container.querySelector("canvas")?.getBoundingClientRect().height,
      ).toBe(300);
    });
    // No design-system stylesheet is loaded here, so the fallback palette applies
    await vi.waitFor(() => {
      expect(
        readOption(captured, ["series", 0, "data", 0, "itemStyle", "color"]),
      ).toBe(DEFAULT_ECHART_THEME.palette[0]);
    });

    unmount();

    expect(captured.instance?.isDisposed()).toBe(true);
  });

  it("exposes the rs-echart hook and merges the consumer class", () => {
    const { container } = render(() => (
      <BarChart data={DATA} x="month" y="sales" class="custom" />
    ));
    const root = container.querySelector(".rs-echart");

    expect(root?.classList.contains("custom")).toBe(true);
  });

  it("groups tidy data through the color channel", async () => {
    const captured: Captured = { instance: undefined };
    render(() => (
      <Chart
        type="bar"
        data={TIDY_DATA}
        x="month"
        y="amount"
        color="metric"
        onInit={(inst) => {
          captured.instance = inst;
        }}
      />
    ));

    await vi.waitFor(() => {
      expect([
        readOption(captured, ["series", 0, "name"]),
        readOption(captured, ["series", 1, "name"]),
      ]).toStrictEqual(["Sales", "Returns"]);
    });
  });

  it("applies the native option transform before rendering", async () => {
    const captured: Captured = { instance: undefined };
    render(() => (
      <BarChart
        data={DATA}
        x="month"
        y="sales"
        onInit={(inst) => {
          captured.instance = inst;
        }}
        optionTransform={(option) => ({ ...option, animationDuration: 123 })}
      />
    ));

    await vi.waitFor(() => {
      expect(readOption(captured, ["animationDuration"])).toBe(123);
    });
  });

  it("colors axis labels from the theme", async () => {
    const captured: Captured = { instance: undefined };
    render(() => (
      <BarChart
        data={DATA}
        x="month"
        y="sales"
        onInit={(inst) => {
          captured.instance = inst;
        }}
      />
    ));

    await vi.waitFor(() => {
      expect(readOption(captured, ["xAxis", 0, "axisLabel", "color"])).toBe(
        DEFAULT_ECHART_THEME.textColor,
      );
    });
  });
});
