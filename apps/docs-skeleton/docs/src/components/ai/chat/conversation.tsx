import type { JSX } from "@solidjs/web";

import { ArrowDownIcon } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { createContext, createSignal, onSettled, useContext } from "solid-js";

import { cn } from "../../../lib/cn";
import { t } from "../../../lib/t";

interface Scroll {
  follow: boolean;
  /** Turns mounted after the initial scroll are newly asked. */
  ready: boolean;
  /** Last programmatic scroll position, used to distinguish reader scrolls. */
  set?: number;
  lastTop: number;
  frame?: number;
}

const ConversationContext = createContext<{ pin: () => void }>();

/**
 * Follow the answer until the reader scrolls up.
 *
 * A new turn resumes following.
 */
export function Conversation(props: { class?: string; children: JSX.Element }) {
  let scroller!: HTMLDivElement;
  let list!: HTMLDivElement;
  const state: Scroll = { follow: true, ready: false, lastTop: 0 };
  const [atEnd, setAtEnd] = createSignal(true);
  const context = {
    pin() {
      if (!state.ready) return;
      state.follow = true;
      glide(scroller, state);
    },
  };

  onSettled(() => {
    state.ready = true;
    jump(scroller, state, endOf(scroller));

    const observer = new ResizeObserver(() => {
      if (state.follow) glide(scroller, state);
      setAtEnd(isAtEnd(scroller, state));
    });
    observer.observe(list);
    observer.observe(scroller);

    const onScroll = () => {
      const top = scroller.scrollTop;
      if (state.set === undefined || Math.abs(top - state.set) > 1) {
        stop(state);
        if (top < state.lastTop - 1) state.follow = false;
        else if (isAtEnd(scroller, state)) state.follow = true;
      }
      state.lastTop = top;
      setAtEnd(isAtEnd(scroller, state));
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      state.ready = false;
      observer.disconnect();
      stop(state);
      scroller.removeEventListener("scroll", onScroll);
    };
  });

  return (
    <div class={cn("relative min-h-0", props.class)}>
      <div
        ref={scroller}
        class="fd-scroll-container size-full overflow-y-auto overscroll-contain"
        style={{
          "mask-image":
            "linear-gradient(to bottom, transparent, white 1rem, white calc(100% - 1rem), transparent)",
        }}
      >
        <div
          ref={list}
          role="log"
          class="flex min-h-full flex-col gap-8 px-3 pt-2 pb-6"
        >
          <ConversationContext value={context}>
            {props.children}
          </ConversationContext>
        </div>
      </div>
      <Button
        type="button"
        aria-label={t("Scroll to latest", { note: "aria-label" })}
        tabindex={atEnd() ? -1 : 0}
        data-hidden={atEnd() ? "true" : "false"}
        aria-hidden={atEnd() ? "true" : undefined}
        class="absolute bottom-3 left-1/2 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border bg-fd-popover text-fd-muted-foreground shadow-lg transition-[opacity,translate,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-fd-popover-foreground data-[hidden=true]:pointer-events-none data-[hidden=true]:translate-y-2 data-[hidden=true]:opacity-0 motion-reduce:transition-none"
        onClick={context.pin}
      >
        <ArrowDownIcon class="size-4" />
      </Button>
    </div>
  );
}

export function Turn(props: { children: JSX.Element }) {
  const { pin } = useContext(ConversationContext);
  onSettled(pin);

  return <div class="flex flex-col gap-4">{props.children}</div>;
}

function endOf(scroller: HTMLElement) {
  return scroller.scrollHeight - scroller.clientHeight;
}

/** Treat a glide as being at the end. */
function isAtEnd(scroller: HTMLElement, state: Scroll) {
  return state.frame !== undefined || endOf(scroller) - scroller.scrollTop < 8;
}

function jump(scroller: HTMLElement, state: Scroll, top: number) {
  scroller.scrollTop = top;
  state.set = scroller.scrollTop;
}

function stop(state: Scroll) {
  if (state.frame !== undefined) cancelAnimationFrame(state.frame);
  state.frame = undefined;
}

let reducedMotion: MediaQueryList | undefined;

/** Ease to the end, even if it moves during the glide. */
function glide(scroller: HTMLElement, state: Scroll) {
  stop(state);
  const from = scroller.scrollTop;
  const distance = Math.abs(endOf(scroller) - from);
  reducedMotion ??= matchMedia("(prefers-reduced-motion: reduce)");
  if (distance < 2 || reducedMotion.matches) {
    jump(scroller, state, endOf(scroller));
    return;
  }

  const duration = Math.min(640, Math.max(320, distance / 2));
  // A frame timestamp can predate this call, so start the clock on the first frame.
  let start: number | undefined;
  const step = (now: number) => {
    start ??= now;
    const progress = Math.min(1, (now - start) / duration);
    jump(
      scroller,
      state,
      from + (endOf(scroller) - from) * (1 - (1 - progress) ** 5),
    );
    state.frame = progress < 1 ? requestAnimationFrame(step) : undefined;
  };
  state.frame = requestAnimationFrame(step);
}
