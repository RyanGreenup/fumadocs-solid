import type { ComponentProps, JSX } from "@solidjs/web";

import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/solid/dialog";
import {
  createContext,
  createMemo,
  createSignal,
  createUniqueId,
  omit,
  onSettled,
  Show,
  useContext,
} from "solid-js";

import type { ImageProps } from "@/framework";

import { Image } from "@/framework";
import { t } from "@/utils/t";
import { nonEmpty } from "@/utils/text";

import type { ViewerItem as Item } from "./ui/image-viewer";

import {
  MIN_ZOOM,
  ViewerControls,
  ViewerFooter,
  ViewerSlides,
} from "./ui/image-viewer";

type ImageZoomProps = ImageProps & {
  /** Image props when zoomed in. */
  zoomInProps?: ComponentProps<"img">;
  /** @deprecated The viewer no longer uses this option. */
  rmiz?: object;
  /** Caption in the viewer. Defaults to the image title. */
  caption?: JSX.Element;
  children?: JSX.Element;
};

type Register = (item: Item) => () => void;
const LightboxContext = createContext<Register | false>(false);

/** An image that opens in a viewer. Images in one `<Lightbox />` share theirs. */
function ImageZoom(props: ImageZoomProps): JSX.Element {
  const isGrouped = useContext(LightboxContext) !== false;
  return (
    <Show
      when={isGrouped}
      fallback={
        <Lightbox>
          <ZoomTrigger {...props} />
        </Lightbox>
      }
    >
      <ZoomTrigger {...props} />
    </Show>
  );
}

function ZoomTrigger(props: ImageZoomProps): JSX.Element {
  const register = useContext(LightboxContext);
  const id = createUniqueId();
  let element!: HTMLElement;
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
    register === false
      ? undefined
      : register({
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

  const rest = omit(props, "zoomInProps", "children", "caption", "rmiz");
  return (
    <DialogTrigger
      payload={id}
      ref={(el) => {
        element = el;
      }}
      aria-label={
        nonEmpty(props.alt) ??
        nonEmpty(props.title) ??
        t("Zoom In", { note: "aria-label" })
      }
      // A button breaks prose margin collapsing; an anchor nests inside linked images.
      // ui-sdk gives the span its button role and tab stop.
      render={(attributes) => <span {...attributes} />}
      class="block w-fit outline-hidden [&_img]:cursor-zoom-in [&:focus-visible_img]:ring-2 [&:focus-visible_img]:ring-fd-ring"
    >
      {props.children ?? (
        <Image
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 900px"
          {...rest}
        />
      )}
    </DialogTrigger>
  );
}

/** Shares one viewer between the images inside it, in document order. */
function Lightbox(props: { children: JSX.Element }): JSX.Element {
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
    return [...registry].toSorted((a, b) =>
      a.element.compareDocumentPosition(b.element) ===
      Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
    );
  });
  const [page, setPage] = createSignal(1);
  const [zoom, setZoom] = createSignal(MIN_ZOOM);

  function show(next: number): void {
    setPage(next);
    setZoom(MIN_ZOOM);
  }

  return (
    <LightboxContext value={register}>
      <Dialog
        onPayloadChange={(payload) => {
          const index = items().findIndex((item) => item.id === payload);
          if (index !== -1) {
            show(index + 1);
          }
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
          <ViewerControls
            zoom={zoom()}
            onZoomChange={(next) => {
              setZoom(next);
            }}
          />
          <ViewerSlides
            items={items()}
            page={page()}
            zoom={zoom()}
            onPageChange={show}
          />
          <ViewerFooter
            items={items()}
            page={page()}
            zoom={zoom()}
            onPageChange={show}
          />
        </DialogContent>
      </Dialog>
    </LightboxContext>
  );
}

export type { ImageZoomProps };
export { ImageZoom, Lightbox };
