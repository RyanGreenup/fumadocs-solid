"use client";

import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselViewport,
} from "@ui-sdk/react/carousel";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Image, type ImageProps } from "fumadocs-core/framework";
import { X, ZoomIn, ZoomOut } from "lucide-react";
import {
  type ComponentProps,
  type CSSProperties,
  createContext,
  type ReactNode,
  use,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { cn } from "../lib/cn";
import { t } from "../lib/t";

export type ImageZoomProps = ImageProps & {
  /**
   * Image props when zoom in
   */
  zoomInProps?: ComponentProps<"img">;

  /**
   * @deprecated No effect, the viewer no longer uses `react-medium-image-zoom`
   */
  rmiz?: object;

  /**
   * Caption in the viewer
   *
   * @defaultValue `title`
   */
  caption?: ReactNode;
};

interface Item {
  id: string;
  element: HTMLElement;
  image: ImageProps;
  caption?: ReactNode;
}

type Registry = ReturnType<typeof createRegistry>;

const LightboxContext = createContext<Registry | null>(null);

function createRegistry() {
  const items = new Set<Item>();
  const listeners = new Set<() => void>();
  let snapshot: Item[] | undefined;

  function notify() {
    snapshot = undefined;
    for (const listener of listeners) listener();
  }

  return {
    register(item: Item) {
      items.add(item);
      notify();
      return () => {
        items.delete(item);
        notify();
      };
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    // slides follow the document order
    getSnapshot(): Item[] {
      return (snapshot ??= Array.from(items).sort((a, b) =>
        a.element.compareDocumentPosition(b.element) &
        Node.DOCUMENT_POSITION_FOLLOWING
          ? -1
          : 1,
      ));
    },
  };
}

const NO_ITEMS: Item[] = [];

export function ImageZoom(props: ImageZoomProps) {
  const registry = use(LightboxContext);
  if (registry) return <Trigger registry={registry} {...props} />;

  return (
    <Lightbox>
      <ImageZoom {...props} />
    </Lightbox>
  );
}

function Trigger({
  registry,
  zoomInProps,
  children,
  caption,
  rmiz: _,
  ...props
}: ImageZoomProps & { registry: Registry }) {
  const id = useId();
  const ref = useRef<HTMLElement>(null);

  useEffect(() =>
    registry.register({
      id,
      element: ref.current!,
      image: {
        src: props.src,
        alt: props.alt,
        width: props.width,
        height: props.height,
        ...zoomInProps,
      },
      caption: caption ?? props.title,
    }),
  );

  return (
    <DialogTrigger
      ref={ref as never}
      payload={id}
      // a `<button>` breaks prose margin collapsing, an `<a>` nests inside linked images
      render={<span tabIndex={0} />}
      className="block w-fit outline-hidden [&_img]:cursor-zoom-in [&:focus-visible_img]:ring-2 [&:focus-visible_img]:ring-fd-ring"
    >
      {children ?? (
        <Image
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 900px"
          {...props}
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
function fitWidth({ width, height }: ImageProps): string | undefined {
  const w = Number(width);
  const h = Number(height);
  if (!(w > 0 && h > 0)) return undefined;
  return `min(100cqw, 100cqh * ${w} / ${h})`;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

/**
 * Browse the zoomable images inside in one viewer
 */
export function Lightbox({ children }: { children: ReactNode }) {
  const [registry] = useState(createRegistry);
  const items = useSyncExternalStore(
    registry.subscribe,
    registry.getSnapshot,
    () => NO_ITEMS,
  );
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const solo = items.length < 2;
  const current = items[page - 1];

  const show = (next: number) => {
    setPage(next);
    setZoom(MIN_ZOOM);
  };

  return (
    <LightboxContext value={registry}>
      <Dialog
        onPayloadChange={(payload) => {
          const index = items.findIndex((item) => item.id === payload);
          if (index !== -1) show(index + 1);
        }}
      >
        {children}
        <DialogBackdrop className="fixed inset-0 z-50 bg-fd-background transition-opacity duration-300 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <DialogContent
          // focus the viewer itself, as fumadocs did, not the zoom buttons
          initialFocus="content"
          className="not-prose group/lb fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none flex-col overscroll-contain border-0 bg-transparent p-0 text-fd-foreground shadow-none outline-hidden transition-opacity duration-300 data-starting-style:opacity-0 data-ending-style:opacity-0"
        >
          <DialogTitle className="sr-only">
            {t("Image Viewer", { note: "aria-label" })}
          </DialogTitle>
          <div
            className={cn(
              "absolute end-3 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-2 flex gap-2",
            )}
          >
            <div
              className={cn(
                controlClass,
                "w-auto overflow-hidden hover:bg-fd-background/60 active:scale-100 max-md:hidden",
              )}
            >
              <button
                type="button"
                aria-label={t("Zoom Out", { note: "aria-label" })}
                disabled={zoom <= MIN_ZOOM}
                onClick={() =>
                  setZoom((v) => Math.max(MIN_ZOOM, v - ZOOM_STEP))
                }
                className={segmentClass}
              >
                <ZoomOut />
              </button>
              <button
                type="button"
                aria-label={t("Zoom In", { note: "aria-label" })}
                disabled={zoom >= MAX_ZOOM}
                onClick={() =>
                  setZoom((v) => Math.min(MAX_ZOOM, v + ZOOM_STEP))
                }
                className={cn(
                  segmentClass,
                  "before:absolute before:inset-y-[22%] before:start-0 before:w-px before:bg-fd-foreground/15",
                )}
              >
                <ZoomIn />
              </button>
            </div>
            <DialogClose
              aria-label={t("Close", { note: "aria-label" })}
              className={controlClass}
            >
              <X />
            </DialogClose>
          </div>

          <Carousel
            aria-label={t("Images", { note: "aria-label" })}
            page={page}
            onPageChange={show}
            drag={zoom === MIN_ZOOM}
            className="flex min-h-0 max-w-none flex-1 flex-col"
          >
            <CarouselViewport className="min-h-0 flex-1 [scrollbar-width:none]">
              <CarouselContent className="h-full">
                {items.map((item, i) => (
                  <CarouselItem
                    key={item.id}
                    className={cn(
                      "h-full min-w-full flex-[0_0_100%] pt-[calc(4rem+env(safe-area-inset-top,0px))] pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:px-12 md:pt-[calc(4.5rem+env(safe-area-inset-top,0px))]",
                      solo
                        ? "md:pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))]"
                        : "md:pb-[calc(8.625rem+env(safe-area-inset-bottom,0px))]",
                    )}
                  >
                    <div
                      className="grid size-full place-items-center overflow-auto [container-type:size]"
                      style={
                        {
                          "--fd-zoom": i === page - 1 ? zoom : MIN_ZOOM,
                        } as CSSProperties
                      }
                    >
                      <Image
                        sizes="100vw"
                        loading="eager"
                        draggable={false}
                        {...item.image}
                        style={{
                          width: fitWidth(item.image),
                          ...item.image.style,
                        }}
                        className={cn(
                          "max-h-full max-w-full h-auto origin-center scale-(--fd-zoom) select-none object-contain transition-[scale] duration-200 md:rounded-lg",
                          item.image.className,
                        )}
                      />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </CarouselViewport>

            <div
              className={cn(
                "pointer-events-none absolute inset-x-0 bottom-0 z-1 flex flex-col items-center gap-3 px-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] transition-opacity",
                zoom > MIN_ZOOM && "invisible opacity-0",
                solo &&
                  "min-h-[calc(4rem+env(safe-area-inset-bottom,0px))] justify-center",
              )}
            >
              <div className="flex max-w-full flex-col items-center text-center">
                {current?.caption && (
                  <p className="pointer-events-auto max-w-full truncate text-[0.8125rem] font-medium select-text [&_a]:underline">
                    {current.caption}
                  </p>
                )}
                {!solo && (
                  <p
                    aria-hidden
                    className="text-[0.6875rem] text-fd-muted-foreground tabular-nums md:sr-only"
                  >
                    {t("{index} of {total}", {
                      variables: {
                        index: String(page),
                        total: String(items.length),
                      },
                    })}
                  </p>
                )}
              </div>
              {!solo && (
                <CarouselIndicatorGroup
                  aria-label={t("Image Thumbnails", { note: "aria-label" })}
                  className="pointer-events-auto flex max-w-full items-center gap-2.5 overflow-x-auto px-10 py-1.25 [scrollbar-width:none] [mask-image:linear-gradient(to_right,transparent,#000_40px,#000_calc(100%-40px),transparent)] max-md:hidden"
                >
                  {items.map((item, i) => (
                    <CarouselIndicator
                      key={item.id}
                      page={i + 1}
                      aria-label={
                        item.image.alt ||
                        t("{index} of {total}", {
                          variables: {
                            index: String(i + 1),
                            total: String(items.length),
                          },
                        })
                      }
                      className="size-18 shrink-0 overflow-hidden rounded-lg opacity-60 outline-hidden transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-fd-ring data-selected:opacity-100 data-selected:ring-2 data-selected:ring-fd-foreground"
                    >
                      <Image
                        src={item.image.src}
                        alt=""
                        width={item.image.width}
                        height={item.image.height}
                        sizes="4.5rem"
                        draggable={false}
                        className="size-full object-cover"
                      />
                    </CarouselIndicator>
                  ))}
                </CarouselIndicatorGroup>
              )}
            </div>
          </Carousel>
        </DialogContent>
      </Dialog>
    </LightboxContext>
  );
}
