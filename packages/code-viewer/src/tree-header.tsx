import type { JSX } from "@solidjs/web";

import { Eye, Maximize2, Minimize2 } from "@lucide/solid";
import { DialogClose, DialogTrigger } from "@ui-sdk/solid/dialog";
import { useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { Toggle } from "@ui-sdk/solid/toggle";
import { Show } from "solid-js";

import type { ViewerState } from "./create-viewer-state";

import { FOLLOW_HOTKEY, FULLSCREEN_HOTKEY } from "./hotkeys";
import { chip, panelHeader } from "./styles";

/** The heading above the tree, with the follow and fullscreen buttons. */
function TreeHeader(props: {
  readonly viewer: ViewerState;
  readonly followToggle: boolean;
}): JSX.Element {
  const followHint = useShortcutHint(FOLLOW_HOTKEY);
  const fullscreenHint = useShortcutHint(FULLSCREEN_HOTKEY);

  return (
    <div class={panelHeader}>
      <span class="mr-auto truncate text-xs font-semibold tracking-wide text-fd-muted-foreground uppercase">
        {props.viewer.label()}
      </span>
      <Show when={props.followToggle}>
        <Toggle
          class={chip}
          pressed={props.viewer.following()}
          onPressedChange={props.viewer.toggleFollowing}
          aria-keyshortcuts={followHint.ariaKeyshortcuts()}
          title={`Follow mode: show whichever file the keyboard is on (${followHint.text()})`}
        >
          <Eye aria-hidden="true" />
          Follow
        </Toggle>
      </Show>
      {/*
       * One button that changes role, rather than two, because the header
       * renders in whichever place the body currently is.
       */}
      <Show
        when={props.viewer.fullscreen()}
        fallback={
          <DialogTrigger
            class={chip}
            aria-keyshortcuts={fullscreenHint.ariaKeyshortcuts()}
            title={`View fullscreen (${fullscreenHint.text()})`}
          >
            <Maximize2 aria-hidden="true" />
            Expand
          </DialogTrigger>
        }
      >
        <DialogClose class={chip} title="Leave fullscreen (Esc)">
          <Minimize2 aria-hidden="true" />
          Exit
        </DialogClose>
      </Show>
    </div>
  );
}

export { TreeHeader };
