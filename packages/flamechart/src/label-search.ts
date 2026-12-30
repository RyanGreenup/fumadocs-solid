import fuzzysort from "fuzzysort";

// A term is tried as a regular expression first. Undefined when it is not one
const toRegex = (term: string): RegExp | undefined => {
  try {
    // oxlint-disable-next-line require-unicode-regexp, security/detect-non-literal-regexp -- the term is the user's own search, and the "u" flag would reject patterns that are valid without it
    return new RegExp(term, "i");
  } catch {
    return undefined;
  }
};

const regexMatches = (term: string, labels: readonly string[]): string[] => {
  const regex = toRegex(term);
  return regex === undefined ? [] : labels.filter((label) => regex.test(label));
};

const fuzzyMatches = (term: string, labels: readonly string[]): string[] =>
  fuzzysort
    // Find every match; the defaults drop weak ones and stop at 10.
    .go(term, labels, { limit: 0, threshold: 0 })
    .map((result) => result.target);

// A comma escaped with a backslash is part of its term
const TERM_SEPARATOR = /(?<!\\),/u;

/**
 * Finds the labels that match a search. Commas separate terms, unless
 * escaped with a backslash, and a label matches when any term does. A term
 * is a case-insensitive regular expression; when it matches nothing, or is
 * not a valid expression, it is matched fuzzily instead.
 */
function labelSearch(search: string, labels: readonly string[]): Set<string> {
  const found = new Set<string>();
  for (const term of search
    .split(TERM_SEPARATOR)
    .filter((part) => part !== "")) {
    const exact = regexMatches(term, labels);
    const matches = exact.length > 0 ? exact : fuzzyMatches(term, labels);
    for (const label of matches) {
      found.add(label);
    }
  }
  return found;
}

/** Escapes a string so a regular expression matches it literally. */
function escapeForRegex(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
}

/**
 * The search that matches exactly one symbol. Its commas are escaped so the
 * search stays one term.
 */
function anchoredSearch(label: string): string {
  const literal = escapeForRegex(label).replaceAll(",", String.raw`\,`);
  return `^${literal}$`;
}

export { anchoredSearch, escapeForRegex, labelSearch };
