/*
 * `mod` is Cmd on macOS and Ctrl elsewhere. The modifier avoids conflicts with
 * the tree's printable-key typeahead. M is for maximise; F and G are taken.
 */
const FOLLOW_HOTKEY = "mod+shift+f";
const GUIDE_HOTKEY = "mod+shift+g";
const FULLSCREEN_HOTKEY = "mod+shift+m";
/** Reaches a viewer without tabbing through the content before it. */
const FOCUS_HOTKEY = "mod+shift+.";

/*
 * Keep the focus marker separate from the styling classes so a restyle cannot
 * silently break the keyboard shortcut.
 */
const FOCUS_ROOT_SELECTOR = "[data-code-viewer-focus-hotkey]";

/** The focusable rows of a tree: files and directories alike. */
const ROW_SELECTOR = '[data-slot="tree-item"]';

/** How much of a viewer must be on screen before the shortcut will jump to it. */
const MIN_VISIBLE_PX = 40;

/**
 * Check rendering visibility and viewport overlap before allowing a focus jump.
 *
 * Viewers shorter than `MIN_VISIBLE_PX` qualify when their full height is visible.
 */
function isOnScreen(root: HTMLElement): boolean {
  if (
    !root.isConnected ||
    !root.checkVisibility({
      contentVisibilityAuto: true,
      opacityProperty: true,
      visibilityProperty: true,
    })
  ) {
    return false;
  }

  const rect = root.getBoundingClientRect();
  const visibleY =
    Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
  const visibleX =
    Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);
  return visibleX > 0 && visibleY >= Math.min(rect.height, MIN_VISIBLE_PX);
}

/**
 * Focus a tree row without scrolling and report success.
 *
 * Prefer the row with the tab stop. If there is none, use the first row.
 */
function focusViewer(root: HTMLElement): boolean {
  const rows = [...root.querySelectorAll<HTMLElement>(ROW_SELECTOR)].filter(
    (row) => row.checkVisibility(),
  );
  const target = rows.find((row) => row.tabIndex === 0) ?? rows[0];
  if (!target) {
    return false;
  }

  // Never scroll: only viewers already on screen are candidates.
  target.focus({ preventScroll: true });
  return root.contains(document.activeElement);
}

/**
 * Focus the next eligible viewer in document order, wrapping after the last.
 *
 * It does not depend on the viewer that registered it: viewers share the keys,
 * and ui-sdk runs only the most recent registration.
 */
function handleFocusHotkey(): void {
  const viewers = [
    ...document.querySelectorAll<HTMLElement>(FOCUS_ROOT_SELECTOR),
  ].filter((viewer) => isOnScreen(viewer));
  const start = viewers.findIndex((viewer) =>
    viewer.contains(document.activeElement),
  );

  // Step past any viewer with no row to focus, such as one with no files.
  for (let step = 1; step <= viewers.length; step += 1) {
    const candidate = viewers[(start + step) % viewers.length];
    if (candidate && focusViewer(candidate)) {
      return;
    }
  }
}

export {
  FOCUS_HOTKEY,
  FOLLOW_HOTKEY,
  FULLSCREEN_HOTKEY,
  GUIDE_HOTKEY,
  handleFocusHotkey,
};
