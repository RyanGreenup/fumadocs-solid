export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-fd-ring";

export const controlBox =
  "rounded-lg border border-fd-muted-foreground/50 bg-fd-background text-sm text-fd-foreground transition-colors hover:border-fd-muted-foreground data-disabled:opacity-50";

export const textControl = `h-9 w-full px-3 placeholder:text-fd-muted-foreground ${controlBox} ${focusRing}`;

export const popup =
  "z-50 origin-(--transform-origin) overflow-y-auto max-h-(--available-height) min-w-(--anchor-width) max-w-[98vw] rounded-xl border bg-fd-popover p-1 text-sm text-fd-popover-foreground shadow-(--shadow-popup) outline-none data-closed:animate-fd-popover-out data-open:animate-fd-popover-in";

export const popupItem =
  "flex w-full cursor-default items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm text-fd-popover-foreground no-underline outline-none select-none data-disabled:opacity-50 data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground";
