// oxlint-disable no-magic-numbers -- unit tables and rounding steps

import type { DisplayValue, FlameUnit } from "./types";

type UnitStep = readonly [divisor: number, suffix: string];

const KIBI = 1024;
const SECOND_NS = 1e9;

const UNIT_STEPS: Readonly<Record<FlameUnit, readonly UnitStep[]>> = {
  bytes: [
    [1, " B"],
    [KIBI, " KiB"],
    [KIBI ** 2, " MiB"],
    [KIBI ** 3, " GiB"],
    [KIBI ** 4, " TiB"],
  ],
  ns: [
    [1, " ns"],
    [1e3, " µs"],
    [1e6, " ms"],
    [SECOND_NS, " s"],
    [60 * SECOND_NS, " min"],
    [3600 * SECOND_NS, " hour"],
    [86_400 * SECOND_NS, " day"],
  ],
  short: [
    [1, ""],
    [1e3, " K"],
    [1e6, " Mil"],
    [1e9, " Bil"],
    [1e12, " Tri"],
  ],
};

const decimalsFor = (scaled: number): number => {
  const magnitude = Math.abs(scaled);
  if (Number.isInteger(scaled) || magnitude >= 100) {
    return 0;
  }
  return magnitude >= 10 ? 1 : 2;
};

/**
 * Scales a value to the largest unit step it reaches and rounds it to about
 * three significant digits.
 */
function formatValue(value: number, unit: FlameUnit = "short"): DisplayValue {
  const magnitude = Math.abs(value);
  let [divisor, suffix]: UnitStep = [1, ""];
  for (const step of UNIT_STEPS[unit]) {
    if (magnitude >= step[0] || step[0] === 1) {
      [divisor, suffix] = step;
    }
  }
  const scaled = value / divisor;
  // Through Number to drop trailing zeros
  const rounded = Number(scaled.toFixed(decimalsFor(scaled)));
  return { numeric: value, suffix, text: String(rounded) };
}

/** Joins the number and the suffix of a formatted value. */
function valueText(display: Readonly<DisplayValue>): string {
  return display.text + display.suffix;
}

/** The share of `total` that `value` is, as a percent with two decimals. */
function getProfilePercentage(value: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round(10_000 * (value / total)) / 100;
}

/** The name of what a unit measures, for headings. */
function unitTitle(unit: FlameUnit): string {
  if (unit === "bytes") {
    return "RAM";
  }
  return unit === "ns" ? "Time" : "Count";
}

export { formatValue, getProfilePercentage, unitTitle, valueText };
