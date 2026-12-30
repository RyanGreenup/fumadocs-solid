import { onSettled } from "solid-js";

interface LoadedDrawing<Module> {
  /** The element to draw in. Nothing is drawn once it has left the page. */
  host: () => Element;
  load: () => Promise<Module>;
  /** Draws with the loaded module, and returns the cleanup. */
  draw: (module: Module) => () => void;
}

/** Loads a browser-only module after hydration, and draws with it. */
export function drawLoaded<Module>(drawing: LoadedDrawing<Module>): void {
  onSettled(() => {
    let dispose!: (() => void) | undefined;
    let cancelled = false;
    const start = async (): Promise<void> => {
      const module = await drawing.load();
      if (!cancelled && drawing.host().isConnected) {
        dispose = drawing.draw(module);
      }
    };
    start().catch(reportError);
    return () => {
      cancelled = true;
      dispose?.();
    };
  });
}
