import { describe, expect, it, vi } from "vitest";

import { whenConnected } from "../src/when-connected";

vi.setConfig({ testTimeout: 5000 });

const box = (): HTMLDivElement => {
  const element = document.createElement("div");
  element.style.height = "50px";
  return element;
};

// An element that is in the document from the start. Its callback marks the
// point where a detached element would have been reported too.
const attachedSentinel = (): { called: () => void; element: HTMLElement } => {
  const element = box();
  document.body.append(element);
  return { called: vi.fn<() => void>(), element };
};

describe("when connected", () => {
  it("waits until the element is in the document", async () => {
    const element = box();
    const sentinel = attachedSentinel();
    const onConnected = vi.fn<() => void>();
    const stop = whenConnected(element, onConnected);
    const stopSentinel = whenConnected(sentinel.element, sentinel.called);
    await vi.waitFor(() => {
      expect(sentinel.called).toHaveBeenCalledOnce();
    });

    expect(onConnected).not.toHaveBeenCalled();

    document.body.append(element);
    await vi.waitFor(() => {
      expect(onConnected).toHaveBeenCalledOnce();
    });
    element.remove();
    sentinel.element.remove();
    stop();
    stopSentinel();
  });

  it("does not call back after it is stopped", async () => {
    const element = box();
    const sentinel = attachedSentinel();
    const onConnected = vi.fn<() => void>();
    const stop = whenConnected(element, onConnected);
    stop();
    document.body.append(element);
    const stopSentinel = whenConnected(sentinel.element, sentinel.called);
    await vi.waitFor(() => {
      expect(sentinel.called).toHaveBeenCalledOnce();
    });

    expect(onConnected).not.toHaveBeenCalled();

    element.remove();
    sentinel.element.remove();
    stopSentinel();
  });
});
