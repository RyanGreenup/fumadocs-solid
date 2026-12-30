import type { ComponentProps, JSX } from "@solidjs/web";

import { cn } from "@/utils/cn";

import { useDocsPage } from "../context";

/** The article element of the page. */
export function Container(props: ComponentProps<"article">): JSX.Element {
  const page = useDocsPage();

  return (
    <main
      class="grid [grid-area:main] justify-items-center"
      data-layout-main=""
    >
      <article
        data-layout-content=""
        data-full={String(page.full)}
        {...props}
        id="nd-page"
        class={cn(
          "flex flex-col min-w-0 w-full max-w-[900px] px-4 py-6 gap-4 md:px-6 md:pt-8 xl:px-8 xl:pt-14",
          "md:in-data-[sidebar-collapsed=true]:pt-16 xl:in-data-[sidebar-collapsed=true]:pt-14",
          page.full && "max-w-[1168px]",
          props.class,
        )}
      >
        {props.children}
      </article>
    </main>
  );
}
