/** A small button of a pane header. */
const chip =
  "inline-flex shrink-0 items-center gap-1 rounded-md border border-fd-border px-1.5 py-0.5 text-xs text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-2 focus-visible:outline-fd-ring data-pressed:border-fd-primary data-pressed:text-fd-primary [&_svg]:size-3.5";

const panelHeader =
  "flex shrink-0 items-center gap-2 border-b border-fd-border px-3 py-1.5";

/** The divider between two panes, a line either way up. */
const handle =
  "shrink-0 bg-fd-border transition-colors hover:bg-fd-primary focus-visible:bg-fd-primary focus-visible:outline-hidden data-dragging:bg-fd-primary data-[orientation=horizontal]:w-px data-[orientation=vertical]:h-px";

/** A line of text standing in for content that is not there. */
const notice = "m-auto p-4 text-sm text-fd-muted-foreground";

/*
 * The box around the viewer, inline and fullscreen alike. `not-prose` keeps
 * Tailwind Typography off both: the fullscreen dialog is not inside the inline
 * box, so the host's own class would not reach it.
 */
const frame =
  "not-prose overflow-hidden rounded-xl border border-fd-border bg-fd-background text-fd-foreground";

export { chip, frame, handle, notice, panelHeader };
