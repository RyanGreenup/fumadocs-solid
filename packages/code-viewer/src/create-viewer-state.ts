import type { ResizableController } from "@ui-sdk/solid/resizable";
import type { TreeItemData } from "@ui-sdk/solid/tree";
import type { Accessor } from "solid-js";

import { createResizableController } from "@ui-sdk/solid/resizable";
import { treeFromPaths } from "@ui-sdk/solid/tree";
import { createMemo, createSignal, untrack } from "solid-js";

import type { CodeViewerProps, ScaffoldFile } from "./types";

const DEFAULT_TREE_WIDTH = 30;
const DEFAULT_GUIDE_HEIGHT = 35;
const MIN_GUIDE_HEIGHT = 15;
const MAX_GUIDE_HEIGHT = 70;
/** The guide is the second panel of its group; the controller takes an index. */
const GUIDE_PANEL = 1;

/** Which file is on show, and how the tree chooses it. */
interface Selection {
  activePath: Accessor<string | undefined>;
  activeFile: Accessor<ScaffoldFile | undefined>;
  /** Show a file in the right pane. Ignore directory paths and unknown values. */
  showPath: (path: string | null | undefined) => void;
  following: Accessor<boolean>;
  /** Toggle follow mode. Turning it on shows the row the keyboard is on at once. */
  toggleFollowing: () => void;
  /** Tell the viewer which row the keyboard moved to. */
  highlight: (path: string) => void;
}

/** The guide region below the source. */
interface Guide {
  /** Without guidance, the region, its divider and its button are all left out. */
  present: Accessor<boolean>;
  /** Whether the region is open. Follows the divider as well as the button. */
  open: Accessor<boolean>;
  toggle: () => void;
  layout: Accessor<number[]>;
  setLayout: (layout: number[]) => void;
  controller: ResizableController;
}

/**
 * Everything the reader can change. Fullscreen transitions remount the body,
 * so it lives above both places the body mounts in.
 */
interface ViewerState extends Selection {
  items: Accessor<TreeItemData[]>;
  label: Accessor<string>;
  guide: Guide;
  fullscreen: Accessor<boolean>;
  setFullscreen: (open: boolean) => void;
  expanded: Accessor<string[]>;
  setExpanded: (expanded: string[]) => void;
  paneLayout: Accessor<number[]>;
  setPaneLayout: (layout: number[]) => void;
  /** Whichever root holds the body: the dialog's sits outside the inline one. */
  root: Accessor<HTMLElement | undefined>;
  setViewerRef: (element: HTMLElement) => void;
  setDialogRef: (element: HTMLElement) => void;
}

/** Collect directory values for the initially expanded tree. */
function directoryValues(items: readonly TreeItemData[]): string[] {
  return items.flatMap((item) =>
    item.children ? [item.value, ...directoryValues(item.children)] : [],
  );
}

function createSelection(props: CodeViewerProps): Selection {
  const byPath = createMemo(
    () => new Map(props.files.map((file) => [file.path, file])),
  );
  const [chosenPath, setChosenPath] = createSignal<string>();
  const [highlighted, setHighlighted] = createSignal<string>();
  const [following, setFollowing] = createSignal(
    untrack(() => props.defaultFollow ?? false),
  );

  const showPath = (path: string | null | undefined): void => {
    if (typeof path === "string" && untrack(byPath).has(path)) {
      setChosenPath(path);
    }
  };

  const activePath = createMemo(() => {
    const chosen = chosenPath();
    if (chosen !== undefined && byPath().has(chosen)) {
      return chosen;
    }
    const requested = props.initialPath;
    return requested !== undefined && byPath().has(requested)
      ? requested
      : props.files[0]?.path;
  });

  const activeFile = createMemo(() => byPath().get(activePath() ?? ""));

  return {
    activePath,
    activeFile,
    showPath,
    following,
    toggleFollowing: () => {
      const on = !untrack(following);
      setFollowing(on);
      if (on) {
        showPath(untrack(highlighted));
      }
    },
    highlight: (path) => {
      // Kept while follow mode is off, so turning it on shows this file.
      setHighlighted(path);
      // Follow mode previews the row the keyboard is on, without Enter.
      if (untrack(following)) {
        showPath(path);
      }
    },
  };
}

function createGuide(props: CodeViewerProps): Guide {
  const controller = createResizableController();
  // Read once: a later prop change must not undo the reader's dragging.
  const [layout, setLayout] = createSignal(
    untrack(() => {
      const height = Math.min(
        MAX_GUIDE_HEIGHT,
        Math.max(MIN_GUIDE_HEIGHT, props.guideHeight ?? DEFAULT_GUIDE_HEIGHT),
      );
      return (props.defaultGuideOpen ?? true)
        ? [100 - height, height]
        : [100, 0];
    }),
  );
  const open = (): boolean => (layout()[GUIDE_PANEL] ?? 0) > 0;

  const present = createMemo(
    () =>
      props.guide !== undefined ||
      props.files.some((file) => file.guide !== undefined),
  );

  return {
    present,
    open,
    toggle: () => {
      // The controller remembers the height the reader dragged it to.
      if (untrack(open)) {
        controller.collapse(GUIDE_PANEL);
      } else {
        controller.expand(GUIDE_PANEL);
      }
    },
    layout,
    setLayout: (next) => {
      setLayout(next);
    },
    controller,
  };
}

/** Create the state of one viewer from its props. */
function createViewerState(props: CodeViewerProps): ViewerState {
  const items = createMemo(() =>
    treeFromPaths(props.files.map((file) => file.path)),
  );
  const [fullscreen, setFullscreen] = createSignal(false);
  // Read once: later changes must not reopen directories the reader closed.
  const [expanded, setExpanded] = createSignal(
    untrack(() => directoryValues(items())),
  );
  const [paneLayout, setPaneLayout] = createSignal(
    untrack(() => {
      const tree = props.treeWidth ?? DEFAULT_TREE_WIDTH;
      return [tree, 100 - tree];
    }),
  );
  const [viewerRef, setViewerRef] = createSignal<HTMLElement>();
  const [dialogRef, setDialogRef] = createSignal<HTMLElement>();

  return {
    ...createSelection(props),
    items,
    label: () => props.label ?? "Project",
    guide: createGuide(props),
    fullscreen,
    setFullscreen: (open) => {
      setFullscreen(open);
    },
    expanded,
    setExpanded: (next) => {
      setExpanded(next);
    },
    paneLayout,
    setPaneLayout: (next) => {
      setPaneLayout(next);
    },
    root: () => (fullscreen() ? dialogRef() : viewerRef()),
    setViewerRef: (element) => {
      setViewerRef(element);
    },
    setDialogRef: (element) => {
      setDialogRef(element);
    },
  };
}

export type { ViewerState };
export { createViewerState, MAX_GUIDE_HEIGHT, MIN_GUIDE_HEIGHT };
