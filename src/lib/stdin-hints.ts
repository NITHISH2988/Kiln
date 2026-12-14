const stdinPatterns: Record<string, RegExp> = {
  java: /(?:\.next(?:Line|Int|Float|Double|Long|Short|Byte|Boolean)?\s*\(|\bSystem\.in\b|\breadLine\s*\()/,
  c: /\b(?:scanf\s*\(|getchar\s*\(|fgets\s*\(|getchar\s*\()/,
  cpp: /\b(?:cin\s*>>|getline\s*\(|scanf\s*\(|std::cin\b)/,
  csharp: /\b(?:Console\.Read(?:Line)?\s*\()/,
  python: /\b(?:input\s*\(|sys\.stdin|stdin\.read\s*\()/,
  javascript: /\b(?:readLine\s*\(|prompt\s*\(|stdin\s*\.)/,
  typescript: /\b(?:readLine\s*\(|prompt\s*\(|stdin\s*\.)/,
  go: /\b(?:fmt\.Scan|bufio\.NewScanner|os\.Stdin|Scan\s*\()/,
  rust: /\b(?:stdin\s*\(\)|read_line\s*\()/,
  ruby: /\b(?:gets\b|STDIN\b)/,
  php: /\b(?:fgets\s*\(\s*STDIN|readline\s*\()/,
  bash: /\b(?:read\s+-r?\b|read\s+\w+)/,
};

export function likelyReadsStdin(language: string, source: string): boolean {
  return stdinPatterns[language]?.test(source) ?? false;
}

export function missingStandardInputHint(language: string, source: string, stdin: string): string | null {
  if (stdin.trim() || !likelyReadsStdin(language, source)) return null;
  if (language === "java") {
    const reads = [...source.matchAll(/\.next(Float|Int|Double|Long|Short|Byte|Boolean|Line)?\s*\(/g)]
      .map((match) => `next${match[1] ?? ""}()`);
    if (reads.length) {
      return `This Java program expects ${reads.join(", ")}. Enter matching values in Standard input, one per line and in this order, then run again.`;
    }
  }
  return "This code reads from standard input, but the input box is empty. Add the values it expects in Standard input, then run again.";
}

export function stdinFailureHint(language: string, source: string, stdin: string, stderr: string): string | null {
  if (stdin.trim() || !likelyReadsStdin(language, source)) return null;
  const endOfInput = /NoSuchElementException|EOFError|unexpected end of input|end of file|EOF when reading|no line found|failed to read line/i.test(stderr);
  return endOfInput
    ? "This program reads from standard input, but the input is empty. Add the expected values in Standard input and run it again."
    : null;
}
