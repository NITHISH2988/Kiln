import test from "node:test";
import assert from "node:assert/strict";
import { likelyReadsStdin, stdinFailureHint } from "./stdin-hints.ts";

test("recognizes common interactive input in Java and other catalog languages", () => {
  assert.equal(likelyReadsStdin("java", "Scanner scanner = new Scanner(System.in); scanner.nextLine();"), true);
  assert.equal(likelyReadsStdin("python", "name = input()"), true);
  assert.equal(likelyReadsStdin("cpp", "std::cin >> value;"), true);
  assert.equal(likelyReadsStdin("javascript", "const answer = readLine();"), true);
  assert.equal(likelyReadsStdin("java", "System.out.println(\"hello\");"), false);
});

test("explains end-of-input errors only when stdin is empty", () => {
  const source = "new Scanner(System.in).nextLine();";
  assert.match(stdinFailureHint("java", source, "", "NoSuchElementException: No line found") ?? "", /Standard input/);
  assert.equal(stdinFailureHint("java", source, "hello\n", "NoSuchElementException: No line found"), null);
  assert.equal(stdinFailureHint("java", source, "", "Compilation failed"), null);
});
