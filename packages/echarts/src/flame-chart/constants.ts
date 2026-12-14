/** Height of one row of bars, in pixels. */
export const PIXELS_PER_LEVEL = 22;
/** Bars at most this wide are drawn muted, without a label or a color. */
export const MUTE_THRESHOLD = 10;
/** Bars narrower than this are not drawn, and neither are their children. */
export const HIDE_THRESHOLD = 0.5;
/** Bars narrower than this get no label. */
export const LABEL_THRESHOLD = 20;
/** Gap left on each side of a bar. */
export const BAR_BORDER_WIDTH = 0.5;
/** Space between the left edge of a bar and its label. */
export const BAR_TEXT_PADDING_LEFT = 4;
/** Width of the strip that marks a collapsible group. */
export const GROUP_STRIP_WIDTH = 3;
/** Space between the group strip and the label. */
export const GROUP_STRIP_PADDING = 3;
/** Space between the left edge of a bar and its group strip. */
export const GROUP_STRIP_MARGIN_LEFT = 4;
/** Extra label offset of a bar that has a group strip. */
export const GROUP_TEXT_OFFSET = 2;
/** Font of the bar labels. Monospace, so a label can be clipped by character. */
export const BAR_FONT = "12px monospace";
/** Label color. The bar palettes are light in both themes. */
export const BAR_TEXT_COLOR = "#222222";
/** Color of the strip that marks a collapsible group. */
export const BAR_GROUP_STRIP_COLOR = "#666666";
/** A parent and its only child merge when the child holds this share. */
export const COLLAPSE_THRESHOLD = 0.99;
/** Fallback muted bar color, used when the theme has no `--muted` token. */
export const FALLBACK_MUTED = "#d9dcdc";
/** Fallback gap color, used when the theme has no `--background` token. */
export const FALLBACK_STROKE = "#ffffff";
/** Duration of the focus and zoom transition, in milliseconds. */
export const UPDATE_ANIMATION_MS = 260;
