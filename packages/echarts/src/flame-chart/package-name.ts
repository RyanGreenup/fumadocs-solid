// oxlint-disable sonarjs/super-linear-regex -- these are the patterns of Grafana and Pyroscope, kept as they are so colors match; they run on symbol names, which are short

// Ways to find the package in a label, one per profiler, tried from the most
// to the least specific
const MATCHERS: readonly RegExp[] = [
  // Phpspy
  /^(?<packageName>(?:[^/]*\/)*)(?<filename>.*\.php+)(?<lineInfo>.*)$/u,
  // Pyspy
  /^(?<packageName>(?:[^/]*\/)*)(?<filename>.*\.py+)(?<lineInfo>.*)$/u,
  // Rbspy
  /^(?<packageName>(?:[^/]*\/)*)(?<filename>.*\.rb+)(?<lineInfo>.*)$/u,
  // Nodespy
  /^(?:\.\/node_modules\/)?(?<packageName>[^/]*)(?<filename>.*\.?(?:jsx?|tsx?)?):(?<functionName>.*):(?<lineInfo>.*)$/u,
  // Gospy
  /^(?<packageName>.*?\/.*?\.|.*?\.|.+)(?<functionName>.*)$/u,
  // Javaspy
  /^(?<packageName>.+\/)(?<filename>.+\.)(?<functionName>.+)$/u,
  // Dotnetspy
  /^(?<packageName>.+)\.(?:.+)\.(?:.+)\(.*\)$/u,
  // Tracing
  /^(?<packageName>.+?):.*$/u,
  // Pyroscope-rs
  /^(?<packageName>[^:]+)/u,
  // Ebpfspy and unknown profilers
  /^(?<packageName>.+)$/u,
];

/**
 * Finds the package of a symbol label, so every symbol of a package can share
 * a color. Returns an empty string when no pattern matches.
 */
function getPackageName(label: string): string {
  for (const matcher of MATCHERS) {
    const match = matcher.exec(label);
    if (match) {
      return match.groups?.["packageName"] ?? "";
    }
  }
  return "";
}

export { getPackageName };
