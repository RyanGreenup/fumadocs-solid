import type { ComponentProps, JSX } from "@solidjs/web";

import { X } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { createEffect, createMemo, createSignal, omit, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { nonEmpty } from "@/utils/text";

type BannerVariant = "rainbow" | "normal";

const defaultColors = [
  "rgba(0,149,255,0.56)",
  "rgba(231,77,255,0.77)",
  "rgba(255,0,0,0.73)",
  "rgba(131,255,166,0.66)",
];

function bannerKey(id: string | undefined): string | undefined {
  return id === undefined ? undefined : `nd-banner-${encodeBase32(id)}`;
}

function isClosed(id: string | undefined): boolean {
  try {
    return id !== undefined && localStorage.getItem(id) === "true";
  } catch {
    // Blocked storage leaves the banner visible.
    return false;
  }
}

function rememberClosed(id: string | undefined): void {
  try {
    if (id !== undefined) {
      localStorage.setItem(id, "true");
    }
  } catch {
    // Blocked storage lets the banner return on reload.
  }
}

/** Reserves space for the banner, and hides a closed one before the page paints. */
function BannerStyles(props: {
  id: string | undefined;
  height: string;
  nonce: ComponentProps<"div">["nonce"];
  changeLayout: boolean;
}): JSX.Element {
  const root = (): string =>
    props.id === undefined ? ":root" : `:root:not(.${props.id})`;
  return (
    <>
      <Show when={props.changeLayout}>
        <style nonce={props.nonce}>
          {`${root()} { --fd-banner-height: ${props.height}; }`}
        </style>
      </Show>
      <Show when={props.id}>
        {(id) => (
          <>
            <style
              nonce={props.nonce}
            >{`.${id()} [data-banner=${id()}] { display: none; }`}</style>
            <script nonce={props.nonce}>
              {`try { if (localStorage.getItem('${id()}') === 'true') document.documentElement.classList.add('${id()}'); } catch {}`}
            </script>
          </>
        )}
      </Show>
    </>
  );
}

function CloseButton(props: { onClick: () => void }): JSX.Element {
  return (
    <Button
      aria-label={t("Close Banner", { note: "aria-label" })}
      onClick={() => {
        props.onClick();
      }}
      class={buttonVariants({
        variant: "ghost",
        class:
          "absolute inset-e-2 top-1/2 -translate-y-1/2 text-fd-muted-foreground/50",
        size: "icon-sm",
      })}
    >
      <X />
    </Button>
  );
}

/**
 * A banner at the top of the page. With an `id`, readers can close it for
 * good.
 */
function Banner(
  props: ComponentProps<"div"> & {
    /**
     * @default 3rem
     */
    height?: string;

    /**
     * @default 'normal'
     */
    variant?: BannerVariant;

    /**
     * For rainbow variant only, customize the colors
     */
    rainbowColors?: string[];

    /**
     * Change Fumadocs layout styles
     *
     * @default true
     */
    changeLayout?: boolean;
  },
): JSX.Element {
  const [open, setOpen] = createSignal(true);
  const key = createMemo(() => bannerKey(nonEmpty(props.id)));
  const height = createMemo(() => props.height ?? "3rem");

  createEffect(key, (id) => {
    setOpen(!isClosed(id));
    if (id !== undefined) {
      document.documentElement.classList.remove(id);
    }
  });

  const rest = omit(
    props,
    "height",
    "variant",
    "rainbowColors",
    "changeLayout",
    "children",
  );
  return (
    <Show when={open()}>
      <div
        {...rest}
        data-banner={key()}
        class={cn(
          "sticky top-0 z-40 flex flex-row items-center justify-center px-4 text-center text-sm font-medium",
          props.variant === "rainbow" ? "bg-fd-background" : "bg-fd-secondary",
          props.class,
        )}
        style={{ height: height() }}
      >
        <BannerStyles
          id={key()}
          height={height()}
          nonce={props.nonce}
          changeLayout={props.changeLayout !== false}
        />
        <Show when={props.variant === "rainbow"}>
          <Flow colors={props.rainbowColors ?? defaultColors} />
        </Show>
        {props.children}
        <Show when={props.id}>
          <CloseButton
            onClick={() => {
              setOpen(false);
              rememberClosed(key());
            }}
          />
        </Show>
      </div>
    </Show>
  );
}

const maskImage =
  "linear-gradient(to bottom,white,transparent), radial-gradient(circle at top center, white, transparent)";

function Flow(props: { colors: string[] }): JSX.Element {
  const gradient = createMemo(() => {
    const { colors } = props;
    const stops = colors.map(
      (color, index) => `${color} ${(index * 50) / colors.length}%`,
    );
    return `repeating-linear-gradient(70deg, ${stops.join(", ")}, ${colors[0]} 50%)`;
  });
  return (
    <>
      <div
        class="absolute inset-0 -z-1"
        style={{
          "mask-image": maskImage,
          "mask-composite": "intersect",
          animation: "fd-moving-banner 20s linear infinite",
          "background-image": gradient(),
          "background-size": "200% 100%",
          filter: "saturate(2)",
        }}
      />
      <style>
        {`@keyframes fd-moving-banner {
            from { background-position: 0% 0;  }
            to { background-position: 100% 0;  }
         }`}
      </style>
    </>
  );
}

/** Encodes text with characters that are safe in a class name and a storage key. */
function encodeBase32(text: string): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  const bits = Array.from(new TextEncoder().encode(text), (byte) =>
    byte.toString(2).padStart(8, "0"),
  ).join("");
  const groups = bits.match(/.{1,5}/gu) ?? [];
  return groups
    .map((group) => alphabet[Number.parseInt(group.padEnd(5, "0"), 2)])
    .join("");
}

export { Banner };
