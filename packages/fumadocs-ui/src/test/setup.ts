import { vi } from "vitest";

vi.stubGlobal("__UI_SDK_STRICT__", true);

if (!("scrollIntoView" in Element.prototype)) {
  Object.assign(Element.prototype, { scrollIntoView: vi.fn<() => void>() });
}
globalThis.ResizeObserver ??= class {
  public observe = vi.fn<() => void>();
  public unobserve = vi.fn<() => void>();
  public disconnect = vi.fn<() => void>();
};

// ui-sdk's recommended stubs for popups in jsdom
if (!("showPopover" in HTMLElement.prototype)) {
  Object.assign(HTMLElement.prototype, {
    showPopover: vi.fn<() => void>(),
    hidePopover: vi.fn<() => void>(),
  });
}
if (!("getAnimations" in Element.prototype)) {
  Object.assign(Element.prototype, { getAnimations: () => [] });
}

document.head.innerHTML +=
  "<style>[popover] { display: block !important }</style>";
