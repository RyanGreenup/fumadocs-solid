import type { JSX } from "@solidjs/web";

/** Describe a source file and its optional guidance. */
interface ScaffoldFile {
  /** Slash-separated path from the project root, such as `src/index.ts`, that defines the tree structure. */
  path: string;
  /** The file body, shown verbatim in the right pane unless `renderCode` draws it. */
  content: string;
  /** Header label, such as `typescript`, that `renderCode` can use to select a grammar. */
  language?: string;
  /**
   * Draw the notes shown below the source. If absent, the viewer uses the
   * project guidance.
   *
   * A function, not an element: an element is created whether or not its
   * file is on show, and one that is never shown breaks hydration.
   */
  guide?: () => JSX.Element;
}

interface CodeViewerProps {
  files: readonly ScaffoldFile[];
  /** Heading above the tree, and the tree's accessible name. Defaults to "Project". */
  label?: string | undefined;
  /** Height of the viewer in CSS pixels. Defaults to 460. */
  height?: number | undefined;
  /** Path selected on first render. Defaults to the first file. */
  initialPath?: string | undefined;
  /** Percentage width of the tree pane, 0 to 100. Defaults to 30. */
  treeWidth?: number | undefined;
  /** Show the follow mode button and enable its shortcut. Defaults to false. */
  followToggle?: boolean | undefined;
  /** Allow the page-wide shortcut to focus this viewer. Defaults to true. */
  focusHotkey?: boolean | undefined;
  /**
   * Start in follow mode. Defaults to false.
   *
   * Without `followToggle`, the viewer provides no control to disable follow mode.
   */
  defaultFollow?: boolean | undefined;
  /** Draw the project guidance, for files without their own `guide`. */
  guide?: (() => JSX.Element) | undefined;
  /**
   * Percentage height of the guide region, 0 to 100, before any dragging.
   * Defaults to 35.
   */
  guideHeight?: number | undefined;
  /** Start with the guide region open. Defaults to true. */
  defaultGuideOpen?: boolean | undefined;
  /**
   * Draw a file's source, for example highlighted. Return a `pre`.
   *
   * Without it, the viewer shows `content` as plain text.
   */
  renderCode?: ((file: ScaffoldFile) => JSX.Element) | undefined;
  class?: string | undefined;
}

export type { CodeViewerProps, ScaffoldFile };
