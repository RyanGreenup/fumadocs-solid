import type { ShortcutOptions } from "@ui-sdk/solid/shortcuts";
import type { Accessor } from "solid-js";

import { useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts";

import type { ViewerState } from "./create-viewer-state";
import type { CodeViewerProps } from "./types";

import {
  FOCUS_HOTKEY,
  FOLLOW_HOTKEY,
  FULLSCREEN_HOTKEY,
  GUIDE_HOTKEY,
  handleFocusHotkey,
} from "./hotkeys";

/**
 * Register the viewer's shortcuts for the life of the component.
 *
 * Returns the `aria-keyshortcuts` value of the one that focuses a viewer.
 */
function useViewerShortcuts(
  props: CodeViewerProps,
  viewer: ViewerState,
): Accessor<string> {
  /*
   * Scope the shortcuts to this viewer, so the keys do nothing in other
   * viewers. `layer` makes them the dialog's own while it is open, which is
   * what keeps them running over the modal.
   */
  const scoped = (): ShortcutOptions => {
    // Read here, not in a getter, so they register again when the body moves.
    const layer = viewer.root();
    return {
      ...(layer && { layer }),
      when: () => viewer.root()?.contains(document.activeElement) === true,
    };
  };

  useShortcut(
    () => (props.followToggle === true ? FOLLOW_HOTKEY : undefined),
    viewer.toggleFollowing,
    scoped,
  );
  useShortcut(
    () => (viewer.guide.present() ? GUIDE_HOTKEY : undefined),
    viewer.guide.toggle,
    scoped,
  );
  // Closing needs no shortcut of its own: Escape is the dialog's.
  useShortcut(
    FULLSCREEN_HOTKEY,
    () => {
      viewer.setFullscreen(!viewer.fullscreen());
    },
    scoped,
  );
  useShortcut(
    () => (props.focusHotkey === false ? undefined : FOCUS_HOTKEY),
    handleFocusHotkey,
    // Keep it out of text fields, such as the search box.
    { allowInInput: false },
  );

  return useShortcutHint(FOCUS_HOTKEY).ariaKeyshortcuts;
}

export { useViewerShortcuts };
