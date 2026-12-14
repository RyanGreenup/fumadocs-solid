import { render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ECharts, EchartTheme } from "../src";

import {
  BarChart,
  buildTokenTheme,
  createResolvedCssVars,
  cssColorToHex,
  DEFAULT_ECHART_THEME,
  EchartThemeProvider,
} from "../src";

vi.setConfig({ testTimeout: 5000 });

const DATA = [
  { day: "Mon", other: 2, value: 1 },
  { day: "Tue", other: 4, value: 3 },
];

const CUSTOM_THEME: EchartTheme = {
  ...DEFAULT_ECHART_THEME,
  palette: ["#123456", "#654321"],
};

type Vars = () => Record<string, string>;

function renderVars(names: readonly string[]): {
  result: Vars;
  unmount: () => void;
} {
  const captured: { accessor: Vars } = { accessor: () => ({}) };
  const { unmount } = render(() => {
    captured.accessor = createResolvedCssVars(names);
    return <div />;
  });
  return { result: () => captured.accessor(), unmount };
}

function addStyle(rules: readonly string[]): void {
  const style = document.createElement("style");
  style.dataset["test"] = "";
  style.textContent = rules.join("\n");
  document.head.append(style);
}

describe("chart theme", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark");
    delete document.documentElement.dataset["theme"];
    for (const el of document.head.querySelectorAll("style[data-test]")) {
      el.remove();
    }
  });

  it("resolves custom properties and reacts to a dark-mode class flip", async () => {
    addStyle([
      ":root { --test-color: rgb(1, 1, 1); }",
      ":root.dark { --test-color: rgb(2, 2, 2); }",
    ]);
    const { result, unmount } = renderVars(["--test-color"]);

    expect(result()["--test-color"]).toBe("rgb(1, 1, 1)");

    document.documentElement.classList.add("dark");

    await vi.waitFor(() => {
      expect(result()["--test-color"]).toBe("rgb(2, 2, 2)");
    });

    unmount();
  });

  it("reacts to a design-system theme switch", async () => {
    addStyle([
      ":root { --test-color: rgb(1, 1, 1); }",
      ':root[data-theme="other"] { --test-color: rgb(3, 3, 3); }',
    ]);
    const { result, unmount } = renderVars(["--test-color"]);
    document.documentElement.dataset["theme"] = "other";

    await vi.waitFor(() => {
      expect(result()["--test-color"]).toBe("rgb(3, 3, 3)");
    });

    unmount();
  });

  it("converts modern css colors to hex", () => {
    expect([
      cssColorToHex("oklch(1 0 0)"),
      cssColorToHex("rgb(255, 0, 0)"),
      cssColorToHex("oklch(1 0 0 / 0%)", "#123456"),
      cssColorToHex("not-a-color"),
      cssColorToHex(""),
    ]).toStrictEqual(["#ffffff", "#ff0000", "#123456", undefined, undefined]);
  });

  it("builds the theme from design-system tokens", () => {
    const theme = buildTokenTheme({
      "--background": "oklch(1 0 0)",
      "--border": "rgb(10, 20, 30)",
      "--chart-1": "rgb(255, 0, 0)",
      "--chart-2": "rgb(0, 255, 0)",
      "--muted-foreground": "rgb(1, 2, 3)",
      "--popover": "rgb(4, 5, 6)",
    });

    expect(theme.palette).toStrictEqual(["#ff0000", "#00ff00"]);
    expect(theme.axisLineColor).toBe("#0a141e");
    expect(theme.textColor).toBe("#010203");
    expect(theme.tooltip.backgroundColor).toBe("#040506");
    // A token that is not defined keeps the fallback
    expect(theme.tooltip.textColor).toBe(
      DEFAULT_ECHART_THEME.tooltip.textColor,
    );
  });

  it("falls back to the default theme when no token is defined", () => {
    expect(buildTokenTheme({})).toStrictEqual(DEFAULT_ECHART_THEME);
  });

  it("injects a provider palette into the chart option", async () => {
    const captured: { instance: ECharts | undefined } = { instance: undefined };
    render(() => (
      <EchartThemeProvider theme={() => CUSTOM_THEME}>
        <div style={{ height: "200px", width: "300px" }}>
          <BarChart
            data={DATA}
            x="day"
            y={["value", "other"]}
            onInit={(inst) => {
              captured.instance = inst;
            }}
          />
        </div>
      </EchartThemeProvider>
    ));

    await vi.waitFor(() => {
      expect(JSON.stringify(captured.instance?.getOption())).toContain(
        "#123456",
      );
    });
  });
});
