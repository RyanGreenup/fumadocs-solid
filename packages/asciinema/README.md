# @ryangreenup/asciinema

A SolidJS component that plays [asciinema](https://asciinema.org) terminal
recordings with
[asciinema-player](https://github.com/asciinema/asciinema-player).

## Requirements

SolidJS 2: `solid-js` and `@solidjs/web` `^2.0.0` are peer dependencies.
`asciinema-player` is a regular dependency and carries its own runtime, so
applications do not install or import it. Its types (`Source`, `Options`,
`Player`, ...) are re-exported from this package.

## Usage

Import the stylesheet once, for example from the app's CSS:

```css
@import "@ryangreenup/asciinema/css/asciinema.css";
```

Then pass a recording as `src`: the URL of an asciicast file, `{ url }`, or
`{ data }` holding the recording itself. Every player option is a prop.

```tsx
import { AsciinemaPlayer } from "@ryangreenup/asciinema";

export function Demo() {
  return (
    <AsciinemaPlayer
      src="/casts/demo.cast"
      idleTimeLimit={1}
      markers={[[2, "Install"]]}
      onReady={(player) => player.addEventListener("ended", () => {})}
    />
  );
}
```

The player is created in the browser once the element is in the document,
created again when `src`, an option or the root `dark` class changes, and
disposed on unmount. `onReady` receives each new `Player`, to play, pause, seek
or listen for events.

## Themes

The default theme, `fumadocs`, matches the fumadocs neutral card colours and has
a light and a `.dark` palette. The player reads its colours once and only
understands hex, so the component creates the player again when the `dark` class
on the root element changes. Override the `--term-color-*` variables with hex
colours to restyle it. Pass `theme` to use one of the player's own themes
instead, such as `"asciinema"`, `"dracula"`, `"monokai"`, `"nord"` or
`"solarized-dark"`.
