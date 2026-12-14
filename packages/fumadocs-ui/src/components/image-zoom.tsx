import type { ComponentProps, JSX } from "@solidjs/web";

import { X, ZoomIn, ZoomOut } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselViewport,
} from "@ui-sdk/solid/carousel";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/solid/dialog";
import {
  createContext,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  omit,
  onSettled,
  Show,
  useContext,
} from "solid-js";

import { Image, type ImageProps } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

export type ImageZoomProps = ImageProps & {
  /** Image props when zoomed in. */
  zoomInProps?: ComponentProps<"img">;
  /** @deprecated The viewer no longer uses this option. */
  rmiz?: object;
  /** Caption in the viewer. Defaults to the image title. */
  caption?: JSX.Element;
  children?: JSX.Element;
};

interface Item {
  id: string;
  element: HTMLElement;
  image: ImageProps;
  caption?: JSX.Element;
}

type Register = (item: Item) => () => void;
const LightboxContext = createContext<Register | null>(null);

export function ImageZoom(props: ImageZoomProps): JSX.Element {
  const register = useContext(LightboxContext);
  if (!register) {
    return (
      <Lightbox>
        <ImageZoom {...props} />
      </Lightbox>
    );
  }

  const id = createUniqueId();
  let element: HTMLSpanElement;
  const image = createMemo(() => ({
    alt: props.alt,
    width: props.width,
    height: props.height,
    ...props.zoomInProps,
    src:
      props.zoomInProps?.src === false
        ? undefined
        : (props.zoomInProps?.src ?? props.src),
  }));
  onSettled(() =>
    register({
      id,
      element,
      get image() {
        return image();
      },
      get caption() {
        return props.caption ?? props.title;
      },
    }),
  );

  return (
    <DialogTrigger
      payload={id}
      ref={(el) => {
        element = el;
      }}
      aria-label={
        props.alt || props.title || t("Zoom In", { note: "aria-label" })
      }
      // A button breaks prose margin collapsing; an anchor nests inside linked images.
      render={(attributes) => (
        <span {...attributes} role="button" tabindex={0} />
      )}
      class="block w-fit outline-hidden [&_img]:cursor-zoom-in [&:focus-visible_img]:ring-2 [&:focus-visible_img]:ring-fd-ring"
    >
      {props.children ?? (
        <Image
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 900px"
          {...omit(props, "zoomInProps", "children", "caption", "rmiz")}
        />
      )}
    </DialogTrigger>
  );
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
  if (!(w > 0 && h > 0)) return undefined;
  return `min(100cqw, 100cqh * ${w} / ${h})`;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export function Lightbox(props: { children: JSX.Element }) {
  const registry = new Set<Item>();
  const [revision, setRevision] = createSignal(0);
  const register: Register = (item) => {
    registry.add(item);
    setRevision((n) => n + 1);
    return () => {
      registry.delete(item);
      setRevision((n) => n + 1);
    };
  };
  const items = createMemo(() => {
    revision();
    return Array.from(registry).sort((a, b) =>
      a.element.compareDocumentPosition(b.element) &
      Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
    );
  });
  const [page, setPage] = createSignal(1);
  const [zoom, setZoom] = createSignal(MIN_ZOOM);
  const solo = createMemo(() => items().length < 2);

  function show(next: number) {
    setPage(next);
    setZoom(MIN_ZOOM);
  }

  function position(index: number) {
    return t("{index} of {total}", {
      variables: { index: String(index), total: String(items().length) },
    });
  }

  return (
    <LightboxContext value={register}>
      <Dialog
        onPayloadChange={(payload) => {
          const index = items().findIndex((item) => item.id === payload);
          if (index !== -1) show(index + 1);
        }}
      >
        {props.children}
        <DialogBackdrop class="fixed inset-0 z-50 bg-fd-background transition-opacity duration-300 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <DialogContent
          // focus the viewer itself, as fumadocs did, not the zoom buttons
          initialFocus="content"
          class="not-prose group/lb fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none flex-col overscroll-contain border-0 bg-transparent p-0 text-fd-foreground shadow-none outline-hidden transition-opacity duration-300 data-starting-style:opacity-0 data-ending-style:opacity-0"
        >
          <DialogTitle class="sr-only">
            {t("Image Viewer", { note: "aria-label" })}
          </DialogTitle>
          <div class="absolute end-3 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-2 flex gap-2">
            <div
              class={cn(
                controlClass,
                "w-auto overflow-hidden hover:bg-fd-background/60 active:scale-100 max-md:hidden",
              )}
            >
              <Button
                aria-label={t("Zoom Out", { note: "aria-label" })}
                disabled={zoom() <= MIN_ZOOM}
                onClick={() => {
                  setZoom((v) => Math.max(MIN_ZOOM, v - ZOOM_STEP));
                }}
                class={segmentClass}
              >
                <ZoomOut />
              </Button>
              <Button
                aria-label={t("Zoom In", { note: "aria-label" })}
                disabled={zoom() >= MAX_ZOOM}
                onClick={() => {
                  setZoom((v) => Math.min(MAX_ZOOM, v + ZOOM_STEP));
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

          <Carousel
            aria-label={t("Images", { note: "aria-label" })}
            page={page()}
            onPageChange={show}
            drag={zoom() === MIN_ZOOM}
            class="flex min-h-0 max-w-none flex-1 flex-col"
          >
            <CarouselViewport class="min-h-0 flex-1 [scrollbar-width:none]">
              <CarouselContent class="h-full">
                <For each={items()}>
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
                            index() === page() - 1 ? zoom() : MIN_ZOOM,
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

          <div
            class={cn(
              "pointer-events-none absolute inset-x-0 bottom-0 z-1 flex flex-col items-center gap-3 px-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] transition-opacity",
              zoom() > MIN_ZOOM && "invisible opacity-0",
              solo() &&
                "min-h-[calc(4rem+env(safe-area-inset-bottom,0px))] justify-center",
            )}
          >
            <div class="flex max-w-full flex-col items-center text-center">
              <Show when={items()[page() - 1]?.caption}>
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
                  {position(page())}
                </p>
              </Show>
            </div>
            <Show when={!solo()}>
              <div
                role="group"
                aria-label={t("Image Thumbnails", { note: "aria-label" })}
                class="pointer-events-auto flex max-w-full items-center gap-2.5 overflow-x-auto px-10 py-1.25 [scrollbar-width:none] [mask-image:linear-gradient(to_right,transparent,#000_40px,#000_calc(100%-40px),transparent)] max-md:hidden"
              >
                <For each={items()}>
                  {(item, index) => (
                    <Button
                      aria-pressed={page() === index() + 1 ? "true" : "false"}
                      aria-label={item.image.alt || position(index() + 1)}
                      onClick={() => show(index() + 1)}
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
              </div>
            </Show>
          </div>
        </DialogContent>
      </Dialog>
    </LightboxContext>
  );
}
