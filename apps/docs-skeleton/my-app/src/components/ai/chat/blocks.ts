const listItem = /^(?:[-*+]|\d{1,9}[.)])\s/u;
const fenceStart = /^ {0,3}(?<fence>`{3,}|~{3,})/u;
const fenceEnd = /^ {0,3}(?<fence>`{3,}|~{3,})$/u;

interface Progress {
  blocks: string[];
  block: string;
  /** The marks that opened the code fence around the current line. */
  fence: string | undefined;
  /** Whether a blank line came before the current one. */
  blank: boolean;
  inList: boolean;
}

function closes(line: string, fence: string): boolean {
  const end = fenceEnd.exec(line.trimEnd())?.groups?.fence;
  return end?.startsWith(fence) === true;
}

/** Adds a line that is neither blank nor in a code fence. */
function addLine(progress: Progress, line: string): void {
  const indented = /^\s/u.test(line);
  const item = listItem.test(line);
  const continues = indented || (progress.inList && item);
  if (progress.block === "") {
    progress.block = line;
  } else if (progress.blank && !continues) {
    progress.blocks.push(progress.block);
    progress.block = line;
  } else {
    progress.block += progress.blank ? `\n\n${line}` : `\n${line}`;
  }

  if (!indented) {
    progress.inList = item;
  }
  progress.blank = false;
  progress.fence = fenceStart.exec(line)?.groups?.fence;
}

/**
 * Split top-level blocks at blank lines.
 *
 * Continue blocks through code fences, indented lines, and list items.
 */
export function splitBlocks(text: string): string[] {
  const progress: Progress = {
    blocks: [],
    block: "",
    fence: undefined,
    blank: false,
    inList: false,
  };
  for (const line of text.split("\n")) {
    if (progress.fence !== undefined) {
      progress.block += `\n${line}`;
      if (closes(line, progress.fence)) {
        progress.fence = undefined;
      }
    } else if (line.trim() === "") {
      progress.blank = true;
    } else {
      addLine(progress, line);
    }
  }
  return progress.block === ""
    ? progress.blocks
    : [...progress.blocks, progress.block];
}
