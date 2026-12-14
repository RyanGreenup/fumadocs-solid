import { type JSX, render } from "@solidjs/web";
import { createAgent } from "@ui-sdk/solid/agent";
import { flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";

import { Carousel, Slide } from "@/components/carousel";
import { mdxComponents } from "@/components/mdx";
import "@/styles/app.css";

function mount(body: () => JSX.Element) {
  const host = document.createElement("div");
  host.style.width = "640px";
  document.body.append(host);
  let dispose: VoidFunction | undefined;
  onTestFinished(() => {
    dispose?.();
    host.remove();
  });
  dispose = render(body, host);
  flush();
  return host;
}

const tour = (props: { autoplay?: boolean; perView?: number } = {}) => (
  <Carousel label="Tour" {...props}>
    <Slide caption="First caption">One</Slide>
    <Slide>Two</Slide>
    <Slide label="The last slide">Three</Slide>
  </Carousel>
);

const activeSlides = (host: HTMLElement) =>
  [...host.querySelectorAll("[data-slot=carousel-item][data-active]")].map(
    (slide) => slide.getAttribute("aria-label"),
  );

test("is registered for MDX", () => {
  expect(mdxComponents.Carousel).toBe(Carousel);
  expect(mdxComponents.Slide).toBe(Slide);
});

test("is a named carousel of slides with a caption", async () => {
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
  expect(labels).toEqual(["1 of 3", "2 of 3", "The last slide"]);
  expect(host.textContent).toContain("First caption");
});

test("pages with Next, the indicators and the arrow keys", async () => {
  const host = mount(() => tour());
  const tabs = page.getByRole("tab");
  await vi.waitFor(() => expect(tabs.elements()).toHaveLength(3));
  await expect
    .element(page.getByRole("button", { name: "Previous slide" }))
    .toHaveAttribute("aria-disabled", "true");

  await page.getByRole("button", { name: "Next slide" }).click();
  await vi.waitFor(() => expect(activeSlides(host)).toEqual(["2 of 3"]));
  await expect.element(tabs.nth(1)).toHaveAttribute("aria-selected", "true");

  await tabs.nth(2).click();
  await vi.waitFor(() =>
    expect(activeSlides(host)).toEqual(["The last slide"]),
  );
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
    expect(activeSlides(host)).toEqual(["1 of 3"]);
  });
});

test("shows a play toggle only when it rotates", async () => {
  mount(() => tour());
  expect(
    page.getByRole("button", { name: /^(Play|Pause)$/ }).elements(),
  ).toHaveLength(0);
});

test("autoplay rotates until the toggle stops it", async () => {
  const host = mount(() => tour({ autoplay: true }));
  const root = host.querySelector("[data-slot=carousel]");
  const pause = page.getByRole("button", { name: "Pause" });
  await expect.element(pause).toBeVisible();
  expect(root?.hasAttribute("data-playing")).toBe(true);
  await pause.click();
  await expect
    .element(page.getByRole("button", { name: "Play" }))
    .toBeVisible();
  expect(root?.hasAttribute("data-playing")).toBe(false);
});

test("an agent finds it and its controls by name", async () => {
  mount(() => tour());
  await vi.waitFor(() =>
    expect(page.getByRole("tab").elements()).toHaveLength(3),
  );
  const agent = createAgent();
  const labels = agent.snapshot().map((entry) => entry.label);
  expect(labels).toContain("Tour");
});
