import type { JSX } from "@solidjs/web";

import { createAgent } from "@ui-sdk/solid/agent";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { Carousel, Slide } from "@/components/carousel";
import { mdxComponents } from "@/components/mdx";

import { mount } from "./mount";

const tour = (
  props: { autoplay?: boolean; perView?: number } = {},
): JSX.Element => (
  <Carousel label="Tour" {...props}>
    <Slide caption="First caption">One</Slide>
    <Slide>Two</Slide>
    <Slide label="The last slide">Three</Slide>
  </Carousel>
);

const activeSlides = (host: HTMLElement): (string | null)[] =>
  [...host.querySelectorAll("[data-slot=carousel-item][data-active]")].map(
    (slide) => slide.getAttribute("aria-label"),
  );

describe("carousel", () => {
  it("is registered for MDX", { timeout: 15_000 }, () => {
    expect(mdxComponents.Carousel).toBe(Carousel);
    expect(mdxComponents.Slide).toBe(Slide);
  });

  it(
    "is a named carousel of slides with a caption",
    { timeout: 15_000 },
    async () => {
      const host = mount(() => tour());

      await expect
        .element(page.getByRole("region", { name: "Tour" }))
        .toBeVisible();
      await expect
        .element(page.getByRole("group", { name: "1 of 3" }))
        .toBeVisible();

      const labels = [
        ...host.querySelectorAll("[data-slot=carousel-item][role=group]"),
      ].map((slide) => slide.getAttribute("aria-label"));

      expect(labels).toStrictEqual(["1 of 3", "2 of 3", "The last slide"]);
      expect(host.textContent).toContain("First caption");
    },
  );

  it(
    "pages with Next, the indicators and the arrow keys",
    { timeout: 15_000 },
    async () => {
      const host = mount(() => tour());
      const tabs = page.getByRole("tab");
      await vi.waitFor(() => {
        expect(tabs.elements()).toHaveLength(3);
      });

      await expect
        .element(page.getByRole("button", { name: "Previous slide" }))
        .toHaveAttribute("aria-disabled", "true");

      await page.getByRole("button", { name: "Next slide" }).click();
      await vi.waitFor(() => {
        expect(activeSlides(host)).toStrictEqual(["2 of 3"]);
      });

      await expect
        .element(tabs.nth(1))
        .toHaveAttribute("aria-selected", "true");

      await tabs.nth(2).click();
      await vi.waitFor(() => {
        expect(activeSlides(host)).toStrictEqual(["The last slide"]);
      });

      await expect
        .element(page.getByRole("button", { name: "Next slide" }))
        .toHaveAttribute("aria-disabled", "true");

      host.querySelector<HTMLElement>("[data-slot=carousel-viewport]")?.focus();
      await vi.waitFor(() => {
        host
          .querySelector("[data-slot=carousel-viewport]")
          ?.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
          );

        expect(activeSlides(host)).toStrictEqual(["1 of 3"]);
      });
    },
  );

  it("shows a play toggle only when it rotates", { timeout: 15_000 }, () => {
    mount(() => tour());

    expect(
      page.getByRole("button", { name: /^(?:Play|Pause)$/u }).elements(),
    ).toHaveLength(0);
  });

  it(
    "autoplay rotates until the toggle stops it",
    { timeout: 15_000 },
    async () => {
      const host = mount(() => tour({ autoplay: true }));
      const root = host.querySelector<HTMLElement>("[data-slot=carousel]");
      const pause = page.getByRole("button", { name: "Pause" });

      await expect.element(pause).toBeVisible();
      expect(root?.dataset.playing).toBeDefined();

      await pause.click();

      await expect
        .element(page.getByRole("button", { name: "Play" }))
        .toBeVisible();
      expect(root?.dataset.playing).toBeUndefined();
    },
  );

  it(
    "an agent finds it and its controls by name",
    { timeout: 15_000 },
    async () => {
      mount(() => tour());
      await vi.waitFor(() => {
        expect(page.getByRole("tab").elements()).toHaveLength(3);
      });
      const agent = createAgent();
      const labels = agent.snapshot().map((entry) => entry.label);

      expect(labels).toContain("Tour");
    },
  );
});
