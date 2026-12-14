import type { ComponentProps } from "@solidjs/web";

import { X } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { createEffect, createMemo, createSignal, omit, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

type BannerVariant = "rainbow" | "normal";

const defaultColors = [
  "rgba(0,149,255,0.56)",
  "rgba(231,77,255,0.77)",
  "rgba(255,0,0,0.73)",
  "rgba(131,255,166,0.66)",
];

export function Banner(
  props: ComponentProps<"div"> & {
    /**
     * @defaultValue 3rem
     */
    height?: string;

    /**
     * @defaultValue 'normal'
     */
    variant?: BannerVariant;

    /**
     * For rainbow variant only, customize the colors
     */
    rainbowColors?: string[];

    /**
     * Change Fumadocs layout styles
     *
     * @defaultValue true
     */
    changeLayout?: boolean;
  },
) {
  const [open, setOpen] = createSignal(true);
  const key = createMemo(() =>
    props.id ? `nd-banner-${encodeBase32(props.id)}` : undefined,
  );
  const height = createMemo(() => props.height ?? "3rem");

  createEffect(key, (id) => {
    let closed = false;
    try {
      closed = !!id && localStorage.getItem(id) === "true";
    } catch {
      // Blocked storage leaves the banner visible.
    }
    setOpen(!closed);
    if (id) document.documentElement.classList.remove(id);
  });

  function onClose() {
    setOpen(false);
    const id = key();
    try {
      if (id) localStorage.setItem(id, "true");
    } catch {
      // Blocked storage lets the banner return on reload.
    }
  }

  return (
    <Show when={open()}>
      <div
        {...omit(
          props,
          "height",
          "variant",
          "rainbowColors",
          "changeLayout",
          "children",
        )}
        data-banner={key()}
        class={cn(
          "sticky top-0 z-40 flex flex-row items-center justify-center px-4 text-center text-sm font-medium",
          props.variant === "rainbow" ? "bg-fd-background" : "bg-fd-secondary",
          props.class,
        )}
        style={{ height: height() }}
      >
        <Show when={props.changeLayout !== false}>
          <style nonce={props.nonce}>
            {`:root${key() ? `:not(.${key()})` : ""} { --fd-banner-height: ${height()}; }`}
          </style>
        </Show>
        <Show when={key()}>
          {(id) => (
            <>
              <style
                nonce={props.nonce}
              >{`.${id()} [data-banner=${id()}] { display: none; }`}</style>
              <script
                nonce={props.nonce}
                innerHTML={`try { if (localStorage.getItem('${id()}') === 'true') document.documentElement.classList.add('${id()}'); } catch {}`}
              />
            </>
          )}
        </Show>
        <Show when={props.variant === "rainbow"}>
          <Flow colors={props.rainbowColors ?? defaultColors} />
        </Show>
        {props.children}
        <Show when={props.id}>
          <Button
            aria-label={t("Close Banner", { note: "aria-label" })}
            onClick={onClose}
            class={buttonVariants({
              variant: "ghost",
              class:
                "absolute inset-e-2 top-1/2 -translate-y-1/2 text-fd-muted-foreground/50",
              size: "icon-sm",
            })}
          >
            <X />
          </Button>
        </Show>
      </div>
    </Show>
  );
}

const maskImage =
  "linear-gradient(to bottom,white,transparent), radial-gradient(circle at top center, white, transparent)";

function Flow(props: { colors: string[] }) {
  const gradient = createMemo(() => {
    const colors = props.colors;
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

function encodeBase32(str: string) {
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  let encoded = "";

  let buffer = 0;
  let bitsLeft = 0;

  for (let i = 0; i < str.length; i++) {
    buffer = (buffer << 8) | str.charCodeAt(i);
    bitsLeft += 8;

    while (bitsLeft >= 5) {
      bitsLeft -= 5;
      encoded += alphabet[(buffer >> bitsLeft) & 31];
    }
  }

  if (bitsLeft > 0) {
    encoded += alphabet[(buffer << (5 - bitsLeft)) & 31];
  }

  return encoded;
}
