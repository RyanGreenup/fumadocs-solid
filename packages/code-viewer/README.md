# @ryangreenup/code-viewer

An editor-style code viewer for SolidJS 2: a file tree on the left, the selected
file on the right, a draggable divider between them, an optional guide pane
below the source, and a fullscreen view. Built on `@ui-sdk/solid` (`Tree`,
`Resizable`, `Dialog`, `Toggle`, shortcuts), so keyboard navigation and ARIA
roles come from the library.

## Requirements

SolidJS 2: `solid-js` and `@solidjs/web` `^2.0.0` are peer dependencies.

The viewer is styled with Tailwind classes on the fumadocs colour tokens
(`fd-border`, `fd-card`, `fd-primary`, ...), so the app's stylesheet must scan
this package:

```css
@source "../node_modules/@ryangreenup/code-viewer/src";
```

## Usage

```tsx
import { CodeViewer } from "@ryangreenup/code-viewer";

export function Demo() {
  return (
    <CodeViewer
      label="my-app"
      followToggle
      files={[
        { path: "src/main.ts", content: "...", language: "typescript" },
        { path: "README.md", content: "...", guide: () => <p>Start here.</p> },
      ]}
    />
  );
}
```

Each file is a `path` and its `content`. The paths make the tree: directories
sort before files, and all start expanded.

## Slots

- `renderCode(file)` draws a file's source and must return a `pre`. Use it to
  highlight. Without it the content is shown as plain text.
- `guide`, on a file or on the viewer, draws the note shown below the source. It
  is a function, so only the note on show is created. A file's own guide wins.
  With no guide anywhere, the pane and its button are left out.

## Props

| Prop               | Default     | What it does                                      |
| ------------------ | ----------- | ------------------------------------------------- |
| `files`            |             | The files to show.                                |
| `label`            | `"Project"` | Heading above the tree, and the tree's name.      |
| `height`           | `460`       | Height in CSS pixels.                             |
| `initialPath`      | first file  | The file shown first.                             |
| `treeWidth`        | `30`        | Width of the tree pane, in percent.               |
| `followToggle`     | `false`     | Show the follow mode button, enable its shortcut. |
| `defaultFollow`    | `false`     | Start in follow mode.                             |
| `focusHotkey`      | `true`      | Let the page-wide shortcut focus this viewer.     |
| `guideHeight`      | `35`        | Height of the guide pane, in percent.             |
| `defaultGuideOpen` | `true`      | Start with the guide pane open.                   |

## Shortcuts

`Mod` is Command on Apple platforms and Control elsewhere. The first three run
only while focus is inside the viewer.

| Keys          | Action                                                  |
| ------------- | ------------------------------------------------------- |
| `Mod+Shift+F` | Toggle follow mode: show the file the keyboard is on.   |
| `Mod+Shift+G` | Open or close the guide pane.                           |
| `Mod+Shift+M` | Enter or leave fullscreen. Escape also leaves.          |
| `Mod+Shift+.` | From anywhere, focus the next viewer that is on screen. |
