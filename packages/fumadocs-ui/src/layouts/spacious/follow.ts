/** The link or button around the target of an event. */
function itemOf(target: EventTarget | null): Element | undefined {
  return target instanceof Element
    ? (target.closest("a[href], button") ?? undefined)
    : undefined;
}

/** a soft block glides to the item under the mouse or keyboard focus */
function follow(area: HTMLDivElement, block: HTMLElement): () => void {
  let current!: Element | undefined;

  const show = (item?: Element): void => {
    if (item === current) {
      return;
    }
    // glide between items, appear in place when coming from outside
    block.style.transitionProperty = current ? "" : "opacity";
    current = item;
    if (!item) {
      block.style.opacity = "0";
      return;
    }

    const rect = item.getBoundingClientRect();
    const origin = area.getBoundingClientRect();
    block.style.translate = `${rect.left - origin.left}px ${rect.top - origin.top}px`;
    block.style.width = `${rect.width}px`;
    block.style.height = `${rect.height}px`;
    // the active item has its own background
    block.style.opacity = item.matches("[data-active=true]") ? "0" : "1";
  };

  const controller = new AbortController();
  const { signal } = controller;
  area.addEventListener(
    "pointerover",
    (e) => {
      const item = itemOf(e.target);
      // hold the position over separators and gaps
      if (item && e.pointerType === "mouse") {
        show(item);
      }
    },
    { signal },
  );
  area.addEventListener(
    "pointerleave",
    () => {
      show();
    },
    { signal },
  );
  area.addEventListener(
    "focusin",
    (e) => {
      if (e.target instanceof Element && e.target.matches(":focus-visible")) {
        show(itemOf(e.target));
      }
    },
    { signal },
  );
  area.addEventListener(
    "focusout",
    () => {
      if (!area.matches(":hover")) {
        show();
      }
    },
    { signal },
  );
  return () => {
    controller.abort();
  };
}

export { follow };
