import test from "node:test";
import assert from "node:assert/strict";
import { likelyReadsStdin, missingStandardInputHint, stdinFailureHint } from "./stdin-hints.ts";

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

test("prevents Java Scanner runs that are guaranteed to fail with empty input", () => {
  const source = "Scanner sc = new Scanner(System.in); float b = sc.nextFloat(); int a = sc.nextInt();";
  assert.match(missingStandardInputHint("java", source, "") ?? "", /nextFloat\(\).*nextInt\(\).*one per line/i);
  assert.equal(missingStandardInputHint("java", source, "2.5\n3"), null);
  assert.equal(missingStandardInputHint("java", "System.out.println(\"hi\");", ""), null);
});
