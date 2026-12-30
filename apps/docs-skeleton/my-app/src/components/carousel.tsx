import type { JSX } from "@solidjs/web";

import { ChevronLeft, ChevronRight, Pause, Play } from "@lucide/solid";
import {
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  Carousel as CarouselRoot,
  CarouselViewport,
} from "@ui-sdk/solid/carousel";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { Repeat, Show } from "solid-js";

import { cn } from "../lib/cn";

interface CarouselProps {
  /** What the slides are, read out by screen readers, like "Setup screenshots". */
  label?: string;
  /** How many slides show at once on wide screens. Narrow screens show one. */
  perView?: number;
  /** Go round: Next on the last slide shows the first. */
  loop?: boolean;
  /** Rotate on its own, every 5 seconds or every given number of milliseconds. */
  autoplay?: boolean | number;
  class?: string;
  children?: JSX.Element;
}

interface SlideProps {
  /** Text under the slide. */
  caption?: JSX.Element;
  /** Names the slide for screen readers instead of its position, like "2 of 5". */
  label?: string;
  class?: string;
  children?: JSX.Element;
}

const control = cn(
  buttonVariants({ color: "secondary", size: "icon-sm" }),
  "rounded-full data-disabled:cursor-default data-disabled:opacity-50 data-disabled:hover:bg-fd-secondary",
);

/**
 * Slides that page one view at a time, for MDX. Put each slide in a `<Slide>`.
 *
 * ```mdx
 * <Carousel label="Screenshots">
 *   <Slide caption="The editor">![The editor](/editor.png)</Slide>
 *   <Slide>Any Markdown, like a list or a code block.</Slide>
 * </Carousel>
 * ```
 */
function Carousel(props: CarouselProps): JSX.Element {
  const perView = (): number => Math.max(1, Math.floor(props.perView ?? 1));
  const interval = (): number | undefined =>
    typeof props.autoplay === "number" ? props.autoplay : undefined;

  return (
    <CarouselRoot
      aria-label={props.label ?? "Carousel"}
      class={cn("my-6 flex flex-col gap-3", props.class)}
      style={{ "--carousel-per-view": String(perView()) }}
      slidesPerPage={perView() > 1 ? "auto" : 1}
      loop={props.loop}
      defaultPlaying={Boolean(props.autoplay)}
      interval={interval()}
    >
      <CarouselViewport class="rounded-xl outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-fd-ring">
        <CarouselContent class="gap-4 max-sm:[--carousel-per-view:1]">
          {props.children}
        </CarouselContent>
      </CarouselViewport>
      <div class="flex items-center gap-2">
        <CarouselIndicatorGroup
          aria-label="Choose a slide"
          class="me-auto flex flex-wrap items-center gap-2"
        >
          {(state) => (
            <Repeat count={state.pageCount ?? 0}>
              {(index) => (
                <CarouselIndicator
                  page={index + 1}
                  aria-label={`Slide ${index + 1}`}
                  class="relative h-2 w-2 rounded-full bg-fd-muted-foreground transition-all duration-200 after:absolute after:-inset-2 hover:bg-fd-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring data-selected:w-5 data-selected:bg-fd-primary"
                />
              )}
            </Repeat>
          )}
        </CarouselIndicatorGroup>
        <Show when={props.autoplay}>
          <CarouselPlayToggle class={control}>
            {(state) => (
              <Show
                when={state.playing}
                fallback={
                  <>
                    <Play aria-hidden="true" />
                    <span class="sr-only">Play</span>
                  </>
                }
              >
                <>
                  <Pause aria-hidden="true" />
                  <span class="sr-only">Pause</span>
                </>
              </Show>
            )}
          </CarouselPlayToggle>
        </Show>
        <CarouselPrevious aria-label="Previous slide" class={control}>
          <ChevronLeft aria-hidden="true" class="rtl:rotate-180" />
        </CarouselPrevious>
        <CarouselNext aria-label="Next slide" class={control}>
          <ChevronRight aria-hidden="true" class="rtl:rotate-180" />
        </CarouselNext>
      </div>
    </CarouselRoot>
  );
}

/** One slide of a `Carousel`. */
function Slide(props: SlideProps): JSX.Element {
  return (
    <CarouselItem
      aria-label={props.label}
      class={cn(
        "flex basis-[calc((100%-(var(--carousel-per-view)-1)*1rem)/var(--carousel-per-view))] flex-col gap-2",
        props.class,
      )}
    >
      <div class="flex flex-1 flex-col justify-center overflow-clip rounded-xl border bg-fd-card p-4 text-sm *:first:mt-0 *:last:mb-0 has-[>img:only-child]:p-0 has-[>p:only-child>img:only-child]:p-0 [&_img]:m-0 [&_img]:w-full [&_img]:rounded-none">
        {props.children}
      </div>
      <Show when={props.caption}>
        {(caption) => (
          <div class="text-center text-sm text-fd-muted-foreground">
            {caption()}
          </div>
        )}
      </Show>
    </CarouselItem>
  );
}

const carouselComponents = { Carousel, Slide };

export type { CarouselProps, SlideProps };
export { Carousel, Slide, carouselComponents };
