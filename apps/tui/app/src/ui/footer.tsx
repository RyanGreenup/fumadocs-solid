import type { JSX } from "@opentui/solid";

import { StatusBar } from "@ryangreenup/tui-components";
import { keyHelp } from "@ryangreenup/tui-example-lib";

const help = keyHelp();

/** The status bar: cursor position, theme name and key help. */
export function Footer(props: {
  count: number;
  cursor: number;
  themeName: string;
}): JSX.Element {
  return (
    <StatusBar
      left={[
        props.count > 0 ? `${props.cursor + 1}/${props.count}` : "0/0",
        props.themeName,
      ].join("  ")}
      items={help}
    />
  );
}
