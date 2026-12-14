import type { JSX } from "@solidjs/web";

import { createSignal, omit } from "solid-js";

import type { InputProps } from "./ui/input";

import { createDebounced } from "./debounce";
import { Input } from "./ui/input";

interface DebouncedInputProps extends Omit<InputProps, "onInput" | "value"> {
  /** Delay in ms between the last key and `onValueChange`. Defaults to 300. */
  debounceMs?: number;
  onValueChange: (value: string) => void;
  value: string;
}

const DEFAULT_DEBOUNCE_MS = 300;

/** Text input that reports its value after the user stops typing. */
function DebouncedInput(props: DebouncedInputProps): JSX.Element {
  const rest = omit(props, "debounceMs", "onValueChange", "value");
  // Starts from the value, and follows it when it changes
  const [text, setText] = createSignal(() => props.value);
  const report = createDebounced(
    (value: string) => {
      props.onValueChange(value);
    },
    () => props.debounceMs ?? DEFAULT_DEBOUNCE_MS,
  );

  return (
    <Input
      size="sm"
      value={text()}
      onInput={(event) => {
        const next = event.currentTarget.value;
        setText(next);
        report(next);
      }}
      {...rest}
    />
  );
}

export { DebouncedInput, type DebouncedInputProps };
