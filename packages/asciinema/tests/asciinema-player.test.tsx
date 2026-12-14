import { cleanup, render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { Player } from "../src";

import styles from "../css/asciinema.css?inline";
import { AsciinemaPlayer, DEFAULT_THEME } from "../src";

vi.setConfig({ testTimeout: 5000 });

// An asciicast v2 recording: a header line, then [time, code, data] events
const RECORDING = [
  JSON.stringify({ height: 4, version: 2, width: 20 }),
  JSON.stringify([0.1, "o", "$ echo hi\r\n"]),
  JSON.stringify([0.5, "o", "hi\r\n"]),
  JSON.stringify([1.5, "o", "$ "]),
].join("\n");

const playerElement = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(".ap-player");

/** A CSS variable as the player element resolves it, or "" with no player. */
const playerVariable = (name: string): string => {
  const element = playerElement();
  return element === null
    ? ""
    : getComputedStyle(element).getPropertyValue(name).trim();
};

describe("asciinema player", () => {
  beforeAll(() => {
    const style = document.createElement("style");
    style.textContent = styles;
    document.head.append(style);
  });

  afterEach(() => {
    cleanup();
  });

  it("creates a player in the fumadocs theme", async () => {
    const onReady = vi.fn<(player: Player) => void>();
    render(() => (
      <AsciinemaPlayer src={{ data: RECORDING }} preload onReady={onReady} />
    ));

    await vi.waitFor(() => {
      expect(onReady).toHaveBeenCalledOnce();
    });
    await vi.waitFor(() => {
      expect(playerElement()).not.toBeNull();
    });

    expect(
      playerElement()?.classList.contains(
        `asciinema-player-theme-${DEFAULT_THEME}`,
      ),
    ).toBe(true);

    const player = onReady.mock.calls[0]?.[0];
    await vi.waitFor(() => {
      expect(player?.getDuration()).toBeCloseTo(1.5);
    });
  });

  it("uses a built-in theme and passes the class through", async () => {
    render(() => (
      <AsciinemaPlayer class="demo" src={{ data: RECORDING }} theme="dracula" />
    ));

    await vi.waitFor(() => {
      expect(playerElement()).not.toBeNull();
    });

    expect(document.querySelector(".ap-host.demo")).not.toBeNull();
    expect(
      playerElement()?.classList.contains("asciinema-player-theme-dracula"),
    ).toBe(true);
  });

  it("creates the player again when an option changes", async () => {
    const onReady = vi.fn<(player: Player) => void>();
    const [speed, setSpeed] = createSignal(1);
    render(() => (
      <AsciinemaPlayer
        src={{ data: RECORDING }}
        speed={speed()}
        onReady={onReady}
      />
    ));

    await vi.waitFor(() => {
      expect(onReady).toHaveBeenCalledOnce();
    });
    setSpeed(2);
    await vi.waitFor(() => {
      expect(onReady).toHaveBeenCalledTimes(2);
    });
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".ap-player")).toHaveLength(1);
    });
  });

  it("uses the dark palette under data-color-scheme dark", async () => {
    const onReady = vi.fn<(player: Player) => void>();
    render(() => (
      <AsciinemaPlayer src={{ data: RECORDING }} onReady={onReady} />
    ));

    await vi.waitFor(() => {
      expect(onReady).toHaveBeenCalledOnce();
    });

    document.documentElement.dataset["colorScheme"] = "dark";

    try {
      await vi.waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(2);
      });
      // The player reads its colours from these variables when it is created
      await vi.waitFor(() => {
        expect(playerVariable("--term-color-background")).toBe("#0a0a0a");
      });
    } finally {
      delete document.documentElement.dataset["colorScheme"];
    }
  });

  it("creates the player again when the dark class changes", async () => {
    const onReady = vi.fn<(player: Player) => void>();
    render(() => (
      <AsciinemaPlayer src={{ data: RECORDING }} onReady={onReady} />
    ));

    await vi.waitFor(() => {
      expect(onReady).toHaveBeenCalledOnce();
    });

    document.documentElement.classList.add("dark");

    try {
      await vi.waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(2);
      });
    } finally {
      document.documentElement.classList.remove("dark");
    }
  });

  it("disposes the player when it unmounts", async () => {
    const { unmount } = render(() => (
      <AsciinemaPlayer src={{ data: RECORDING }} />
    ));

    await vi.waitFor(() => {
      expect(playerElement()).not.toBeNull();
    });
    unmount();

    expect(playerElement()).toBeNull();
  });
});
