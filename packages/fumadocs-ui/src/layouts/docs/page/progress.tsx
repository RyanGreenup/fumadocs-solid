import type { JSX } from "@solidjs/web";

import { Progress } from "@ui-sdk/solid/progress";
import { createMemo } from "solid-js";

import { useItems } from "@/components/toc";
import { t } from "@/utils/t";

/** A ring that fills with the reader's progress through the headings. */
function PageProgress(props: { class: string }): JSX.Element {
  const progress = createMemo(() => {
    const items = useItems();
    const last = items.findLastIndex((item) => item.active);
    return (last + 1) / Math.max(1, items.length);
  });
  const circumference = 2 * Math.PI * 7.5;
  return (
    <Progress
      aria-label={t("On this page")}
      render={(part) => <span {...part} />}
      value={progress()}
      max={1}
      class={props.class}
    >
      <svg
        viewBox="0 0 18 18"
        aria-hidden="true"
        style={{ width: "18px", height: "18px" }}
      >
        <circle
          cx="9"
          cy="9"
          r="7.5"
          fill="none"
          stroke-width="1.5"
          class="stroke-current/25"
        />
        <circle
          cx="9"
          cy="9"
          r="7.5"
          fill="none"
          stroke-width="1.5"
          stroke="currentColor"
          stroke-dasharray={String(circumference)}
          stroke-dashoffset={String(circumference * (1 - progress()))}
          stroke-linecap="round"
          transform="rotate(-90 9 9)"
          class="transition-all"
        />
      </svg>
    </Progress>
  );
}

export { PageProgress };
