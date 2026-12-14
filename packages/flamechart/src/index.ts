/** The package's whole public surface. */
export { Flamegraph } from "./flamegraph";
export { FoldedStacksDialog } from "./folded-stacks-dialog";
export type { FoldedStacksDialogProps } from "./folded-stacks-dialog";
export type {
  BarTarget,
  ContextMenuButton,
  FlamegraphProps,
  PaneView,
} from "./types";
// The profile format, so a consumer needs no second import to build one
export { foldedToFrame } from "@ryangreenup/echarts";
export type {
  FlameFrame,
  FlameUnit,
  FoldedStacksInput,
  TextAlign,
} from "@ryangreenup/echarts";
