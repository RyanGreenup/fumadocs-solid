/**
 * Call a function once, when an element is in the document and laid out.
 *
 * A virtualizer reads the window of its scroll element the first time it sees
 * the element, and measures and follows scrolling through that window. An
 * element that Solid has built but not yet inserted has no window, which is
 * the case when the table is first rendered inside a pending route or a
 * Suspense boundary. A virtualizer handed the element then never measures it
 * and renders no rows. So hand the element over from this callback.
 *
 * It can run in a ref callback. A ref callback cannot own a cleanup, so the
 * caller registers the function this returns with `onCleanup` in the
 * component body.
 * @param element - The element to wait for.
 * @param onConnected - Called once, on the frame after the element is first
 *   observed in the document.
 * @returns A function that stops the wait; `onConnected` is not called
 *   after it.
 */
function whenConnected(
  element: HTMLElement,
  onConnected: () => void,
): () => void {
  const pending: { frame?: number } = {};
  const observer = new ResizeObserver(() => {
    if (!element.isConnected) {
      return;
    }
    observer.disconnect();
    // On the next frame, outside the observer callback, so that what the
    // virtualizer measures there is not reported as a ResizeObserver loop
    pending.frame = requestAnimationFrame(onConnected);
  });
  observer.observe(element);
  return () => {
    observer.disconnect();
    if (pending.frame !== undefined) {
      cancelAnimationFrame(pending.frame);
    }
  };
}

export { whenConnected };
