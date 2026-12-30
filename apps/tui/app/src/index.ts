import { render } from "@opentui/solid";
import { createComponent } from "solid-js";

import { App } from "./app.tsx";

// Usage: rust-example [item...]. Print help before taking over the terminal.
const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  process.stdout.write("usage: rust-example [item...]\n");
} else {
  await render(
    () => createComponent(App, { items: args.length > 0 ? args : undefined }),
    {
      exitOnCtrlC: true,
    },
  );
}
