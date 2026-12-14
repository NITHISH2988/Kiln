import test from "node:test";
import assert from "node:assert/strict";
import { likelyReadsStdin, missingStandardInputHint, stdinFailureHint } from "./stdin-hints.ts";

test("recognizes common interactive input in Java and other catalog languages", () => {
  assert.equal(likelyReadsStdin("java", "Scanner scanner = new Scanner(System.in); scanner.nextLine();"), true);
  assert.equal(likelyReadsStdin("java", "float b = sc.nextFloat(); int a = sc.nextInt(); double c = sc.nextDouble();"), true);
  assert.equal(likelyReadsStdin("python", "name = input()"), true);
  assert.equal(likelyReadsStdin("cpp", "std::cin >> value;"), true);
  assert.equal(likelyReadsStdin("javascript", "const answer = readLine();"), true);
  assert.equal(likelyReadsStdin("java", "System.out.println(\"hello\");"), false);
});

test("explains end-of-input errors only when stdin is empty", () => {
  const source = "new Scanner(System.in).nextLine();";
  assert.match(stdinFailureHint("java", source, "", "NoSuchElementException: No line found") ?? "", /Standard input/);
  assert.match(stdinFailureHint("java", source, "hello\n", "NoSuchElementException: No line found") ?? "", /more input than it received/i);
  assert.equal(stdinFailureHint("java", source, "", "Compilation failed"), null);
});

test("prevents Java Scanner runs that are guaranteed to fail with empty input", () => {
  const source = "Scanner sc = new Scanner(System.in); float b = sc.nextFloat(); int a = sc.nextInt();";
  assert.match(missingStandardInputHint("java", source, "") ?? "", /nextFloat\(\).*nextInt\(\).*one per line/i);
  assert.equal(missingStandardInputHint("java", source, "2.5\n3"), null);
  assert.equal(missingStandardInputHint("java", "System.out.println(\"hi\");", ""), null);
});

test("recognizes the exact Java Scanner pattern from the reported failure", () => {
  const source = `Scanner sc = new Scanner(System.in);
float b = sc.nextFloat();
int a = sc.nextInt();
double c = sc.nextDouble();
long d = sc.nextLong();
char ch = sc.next().charAt(0);
String s = sc.next();`;
  assert.equal(likelyReadsStdin("java", source), true);
  assert.match(missingStandardInputHint("java", source, "") ?? "", /nextFloat\(\).*nextInt\(\).*nextDouble\(\).*nextLong\(\).*next\(\).*one per line/i);
});

test("guides Scanner chat loops to provide messages and the exit word", () => {
  const source = 'Scanner scanner = new Scanner(System.in); while (true) { String input = scanner.nextLine().toLowerCase().trim(); if (input.equals("bye")) break; }';
  assert.match(missingStandardInputHint("java", source, "") ?? "", /one message per line.*bye/i);
  assert.match(stdinFailureHint("java", source, "hello\n", "NoSuchElementException: No line found") ?? "", /finish with bye/i);
});
