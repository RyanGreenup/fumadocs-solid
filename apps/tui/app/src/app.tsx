import type { JSX } from "@opentui/solid";

import { ThemeProvider } from "@ryangreenup/tui-components";

import { Main } from "./ui/main.tsx";

/**
 * The root component. Theme colors (useTheme) are only available inside ThemeProvider.
 *
 * `waitForTerminal={false}` draws the first frame at once instead of waiting
 * ~300ms for terminal palette detection.
 */
export function App(props: { items?: readonly string[] }): JSX.Element {
  return (
    <ThemeProvider waitForTerminal={false}>
      <Main items={props.items} />
    </ThemeProvider>
  );
}
