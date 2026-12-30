/**
 * Calls `close` for a click outside an element.
 *
 * @param element - Returns the element, read at each click.
 * @param close - Runs for each click outside it.
 * @returns A function that stops listening.
 */
export function onOutsideClick(
  element: () => HTMLElement,
  close: () => void,
): () => void {
  const listen = (event: MouseEvent): void => {
    if (!event.composedPath().includes(element())) {
      close();
    }
  };
  globalThis.addEventListener("click", listen);
  return () => {
    globalThis.removeEventListener("click", listen);
  };
}
