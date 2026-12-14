/**
 * Payload for `onValueChange`: a clicked data point (`dot`) or a legend
 * entry (`category`), or `undefined`.
 */
type AreaChartEventProps =
  | {
      eventType: "dot" | "category";
      categoryClicked: string;
      [key: string]: unknown;
    }
  | undefined;

/** Payload for `tooltipCallback`: the hover state of the chart tooltip. */
interface TooltipCallbackProps {
  active: boolean;
  label: string;
  payload: {
    category: string;
    value: number;
    color: string;
  }[];
}

export type { AreaChartEventProps, TooltipCallbackProps };
