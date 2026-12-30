import type { JSX } from "@solidjs/web";

import { X, ZoomIn, ZoomOut } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselViewport,
} from "@ui-sdk/solid/carousel";
import { DialogClose } from "@ui-sdk/solid/dialog";
import { For, Show } from "solid-js";

import type { ImageProps } from "@/framework";

import { Image } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { nonEmpty } from "@/utils/text";

interface ViewerItem {
  id: string;
  element: HTMLElement;
  image: ImageProps;
  caption?: JSX.Element;
}

interface ViewerProps {
  items: ViewerItem[];
  /** The number of the current image, from 1. */
  page: number;
  zoom: number;
  onPageChange: (page: number) => void;
}

const controlClass =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-fd-foreground/15 bg-fd-background/60 text-fd-foreground shadow-sm outline-hidden backdrop-blur-xl backdrop-saturate-150 transition-[background-color,scale] duration-150 hover:bg-fd-accent/80 focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-96 [&_svg]:size-4";

const segmentClass =
  "relative inline-flex w-9 items-center justify-center outline-hidden transition-colors hover:bg-fd-accent/80 focus-visible:inset-ring-2 focus-visible:inset-ring-fd-ring disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4";

// scale the image up or down to fit the slide, like the upstream viewer did
function fitWidth(image: ImageProps): string | undefined {
  const source = typeof image.src === "object" ? image.src : undefined;
  const w = Number(image.width ?? source?.width);
  const h = Number(image.height ?? source?.height);
  if (!(w > 0 && h > 0)) {
    return undefined;
  }
  return `min(100cqw, 100cqh * ${w} / ${h})`;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

function position(index: number, total: number): string {
  return t("{index} of {total}", {
    variables: { index: String(index), total: String(total) },
  });
}

/** The zoom and close buttons of the image viewer. */
function ViewerControls(props: {
  zoom: number;
  onZoomChange: (zoom: number) => void;
}): JSX.Element {
  return (
    <div class="absolute end-3 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-2 flex gap-2">
      <div
        class={cn(
          controlClass,
          "w-auto overflow-hidden hover:bg-fd-background/60 active:scale-100 max-md:hidden",
        )}
      >
        <Button
          aria-label={t("Zoom Out", { note: "aria-label" })}
          disabled={props.zoom <= MIN_ZOOM}
          onClick={() => {
            props.onZoomChange(Math.max(MIN_ZOOM, props.zoom - ZOOM_STEP));
          }}
          class={segmentClass}
        >
          <ZoomOut />
        </Button>
        <Button
          aria-label={t("Zoom In", { note: "aria-label" })}
          disabled={props.zoom >= MAX_ZOOM}
          onClick={() => {
            props.onZoomChange(Math.min(MAX_ZOOM, props.zoom + ZOOM_STEP));
          }}
          class={cn(
            segmentClass,
            "before:absolute before:inset-y-[22%] before:start-0 before:w-px before:bg-fd-foreground/15",
          )}
        >
          <ZoomIn />
        </Button>
      </div>
      <DialogClose
        aria-label={t("Close", { note: "aria-label" })}
        class={controlClass}
      >
        <X />
      </DialogClose>
    </div>
  );
}

/** The images of the viewer, one per slide. */
function ViewerSlides(props: ViewerProps): JSX.Element {
  const solo = (): boolean => props.items.length < 2;
  return (
    <Carousel
      aria-label={t("Images", { note: "aria-label" })}
      page={props.page}
      onPageChange={(page) => {
        props.onPageChange(page);
      }}
      drag={props.zoom === MIN_ZOOM}
      class="flex min-h-0 max-w-none flex-1 flex-col"
    >
      <CarouselViewport class="min-h-0 flex-1 [scrollbar-width:none]">
        <CarouselContent class="h-full">
          <For each={props.items}>
            {(item, index) => (
              <CarouselItem
                class={cn(
                  "h-full min-w-full flex-[0_0_100%] pt-[calc(4rem+env(safe-area-inset-top,0px))] pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:px-12 md:pt-[calc(4.5rem+env(safe-area-inset-top,0px))]",
                  solo()
                    ? "md:pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))]"
                    : "md:pb-[calc(8.625rem+env(safe-area-inset-bottom,0px))]",
                )}
              >
                <div
                  class="grid size-full place-items-center overflow-auto [container-type:size]"
                  style={{
                    "--fd-zoom":
                      index() === props.page - 1 ? props.zoom : MIN_ZOOM,
                  }}
                >
                  <Image
                    sizes="100vw"
                    loading="eager"
                    draggable="false"
                    {...item.image}
                    style={{
                      width: fitWidth(item.image),
                      ...(typeof item.image.style === "object"
                        ? item.image.style
                        : {}),
                    }}
                    class={cn(
                      "h-auto max-h-full max-w-full origin-center scale-(--fd-zoom) select-none object-contain transition-[scale] duration-200 md:rounded-lg",
                      item.image.class,
                    )}
                  />
                </div>
              </CarouselItem>
            )}
          </For>
        </CarouselContent>
      </CarouselViewport>
    </Carousel>
  );
}

function Thumbnails(props: ViewerProps): JSX.Element {
  return (
    <fieldset
      aria-label={t("Image Thumbnails", { note: "aria-label" })}
      class="pointer-events-auto flex min-w-0 max-w-full items-center gap-2.5 overflow-x-auto px-10 py-1.25 [scrollbar-width:none] [mask-image:linear-gradient(to_right,transparent,#000_40px,#000_calc(100%-40px),transparent)] max-md:hidden"
    >
      <For each={props.items}>
        {(item, index) => (
          <Button
            aria-pressed={props.page === index() + 1 ? "true" : "false"}
            aria-label={
              nonEmpty(item.image.alt) ??
              position(index() + 1, props.items.length)
            }
            onClick={() => {
              props.onPageChange(index() + 1);
            }}
            class="size-18 shrink-0 overflow-hidden rounded-lg opacity-60 outline-hidden transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-fd-ring aria-pressed:opacity-100 aria-pressed:ring-2 aria-pressed:ring-fd-foreground"
          >
            <Image
              src={item.image.src}
              alt=""
              width={item.image.width}
              height={item.image.height}
              sizes="4.5rem"
              draggable="false"
              class="size-full object-cover"
            />
          </Button>
        )}
      </For>
    </fieldset>
  );
}

/** The caption, position and thumbnails below the current image. */
function ViewerFooter(props: ViewerProps): JSX.Element {
  const solo = (): boolean => props.items.length < 2;
  return (
    <div
      class={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 z-1 flex flex-col items-center gap-3 px-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] transition-opacity",
        props.zoom > MIN_ZOOM && "invisible opacity-0",
        solo() &&
          "min-h-[calc(4rem+env(safe-area-inset-bottom,0px))] justify-center",
      )}
    >
      <div class="flex max-w-full flex-col items-center text-center">
        <Show when={props.items[props.page - 1]?.caption}>
          {(caption) => (
            <p class="pointer-events-auto max-w-full truncate text-[0.8125rem] font-medium select-text [&_a]:underline">
              {caption()}
            </p>
          )}
        </Show>
        <Show when={!solo()}>
          <p
            aria-hidden="true"
            class="text-[0.6875rem] text-fd-muted-foreground tabular-nums md:sr-only"
          >
            {position(props.page, props.items.length)}
          </p>
        </Show>
      </div>
      <Show when={!solo()}>
        <Thumbnails {...props} />
      </Show>
    </div>
  );
}

export type { ViewerItem };
export { MIN_ZOOM, ViewerControls, ViewerSlides, ViewerFooter };
