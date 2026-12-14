import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, CircleAlert, Clipboard, Code2, ExternalLink, Play, RotateCcw } from "lucide-react";
import { runCatalogLanguage, type PlayResult } from "@/lib/playground";
import { LanguageMark, type Language } from "@/components/language-hub";
import { runBrowserLanguage } from "@/lib/client-runner";
import { LanguageCodeEditor } from "@/components/language-code-editor";
import { likelyReadsStdin, missingStandardInputHint, stdinFailureHint } from "@/lib/stdin-hints";

export function UniversalPlayground({ language, onBack }: { language: Language; onBack: () => void }) {
  const [code, setCode] = useState(language.code);
  const [stdin, setStdin] = useState("");
  const [result, setResult] = useState<PlayResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [processingLine, setProcessingLine] = useState(-1);
  const [tab, setTab] = useState<"output" | "compiler">("output");
  const [copied, setCopied] = useState(false);
  const [stdinOpen, setStdinOpen] = useState(() => likelyReadsStdin(language.id, language.code));
  const [inputHint, setInputHint] = useState<string | null>(null);
  const stdinInput = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!busy) { setProcessingLine(-1); return; }
    const lineCount = code.split("\n").length;
    let line = 0;
    setProcessingLine(line);
    const timer = window.setInterval(() => {
      line = (line + 1) % lineCount;
      setProcessingLine(line);
    }, 110);
    return () => window.clearInterval(timer);
  }, [busy, code]);

  async function run() {
    if (busy || !code.trim()) return;
    const missingInput = missingStandardInputHint(language.id, code, stdin);
    if (missingInput) {
      setInputHint(missingInput);
      setResult(null);
      setTab("output");
      setStdinOpen(true);
      requestAnimationFrame(() => stdinInput.current?.focus());
      return;
    }
    setInputHint(null);
    setBusy(true);
    try {
      const startedAt = performance.now();
      const next = language.runnerType === "wasm"
        ? await runBrowserLanguage({ language: language.id as "javascript" | "typescript" | "python", code, stdin })
        : await runCatalogLanguage({ data: { language: language.compiler, code, stdin } });
      setResult({ ...next, durationMs: Math.max(1, Math.round(performance.now() - startedAt)) });
      const hint = stdinFailureHint(language.id, code, stdin, next.stderr);
      setInputHint(hint);
      if (hint) setStdinOpen(true);
      setTab(next.success ? "output" : "compiler");
    } catch (error) {
      setInputHint(null);
      setResult({ success: false, exitDetail: "Request failed", stdout: "", stderr: error instanceof Error ? error.message : "The compiler request failed." });
      setTab("compiler");
    } finally { setBusy(false); }
  }

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  function openStdin() {
    setStdinOpen(true);
    requestAnimationFrame(() => stdinInput.current?.focus());
  }

  return <main className="universal-shell">
    <header className="universal-header"><button className="editor-back" onClick={onBack}><ArrowLeft size={15} /> All languages</button><a className="brand" href="/"><span className="brand-mark"><Code2 size={18} /></span> esper<span className="brand-dot">.</span></a><div className="universal-lang"><LanguageMark language={language} /><span>{language.name}</span><span className="runtime-pill">HOSTED RUNTIME</span></div><button className="run-action" onClick={() => void run()} disabled={busy}><Play size={15} fill="currentColor" /> {busy ? "Running…" : "Run code"}<kbd>Ctrl ↵</kbd></button></header>
    <div className="universal-toolbar"><div className="file-tab"><LanguageMark language={language} /><span>main.{extension(language.id)}</span><span className="file-unsaved" /></div><div className="toolbar-right"><span className="runtime-version">{language.runnerType === "wasm" ? "Browser runtime · private by default" : language.runnerType === "onlinecompiler" ? "OnlineCompiler hosted runtime" : "Legacy hosted runtime"}</span><button className="icon-action" title="Copy source" onClick={() => void copy()}>{copied ? <Check size={15} /> : <Clipboard size={15} />}</button><button className="icon-action" title="Reset example" onClick={() => { setCode(language.code); setStdin(""); setResult(null); }}><RotateCcw size={15} /></button></div></div>
    <div className="universal-workspace"><section className="source-panel"><div className="panel-heading"><div><span className="panel-label">SOURCE</span><span className="line-count">{code.split("\n").length} lines</span></div><span className="autosave"><span /> {busy ? "Run activity" : "Local draft"}</span></div><div className="editor-area"><LanguageCodeEditor key={language.id} languageId={language.id} languageName={language.name} value={code} onChange={(next) => { setCode(next); if (likelyReadsStdin(language.id, next)) setStdinOpen(true); setInputHint(null); }} onRun={() => void run()} processingLine={busy ? processingLine : -1} /></div><details className="stdin-panel" open={stdinOpen} onToggle={(event) => setStdinOpen(event.currentTarget.open)}><summary>Standard input <span>{stdin ? "Input added" : likelyReadsStdin(language.id, code) ? "Needed by this code" : "Optional"}</span></summary><textarea ref={stdinInput} aria-label="Program standard input" value={stdin} maxLength={16_000} onChange={(event) => { setStdin(event.target.value); setInputHint(null); }} placeholder="Add input for programs that prompt in the terminal…" />{inputHint && <p className="stdin-hint" role="status">{inputHint}</p>}</details><div className="source-footer"><span><kbd>⌘/Ctrl</kbd> + <kbd>Enter</kbd> to run</span><span>{language.runnerType === "wasm" ? "Runs in your browser. Use readLine() for input." : "Source and input are sent to the hosted compiler. Avoid pasting secrets."}</span></div></section>
      <section className="output-panel"><div className="output-heading"><div className="output-tabs"><button className={tab === "output" ? "active" : ""} onClick={() => setTab("output")}>Program output</button><button className={tab === "compiler" ? "active" : ""} onClick={() => setTab("compiler")}>Compiler</button></div>{busy ? <span className="result-state compiling"><i /> Compiling</span> : result && <span className={`result-state ${result.success ? "success" : "failure"}`}>{result.success ? <Check size={13} /> : <CircleAlert size={13} />}{result.success ? result.exitDetail : "Execution failed"}</span>}</div><div className="output-body">{busy ? <div className="output-empty"><div className="empty-icon compiling-icon"><Play size={17} /></div><strong>Working through your code</strong><span>Compiler and runtime are processing this run.</span></div> : inputHint && !result ? <div className="output-empty"><div className="empty-icon"><CircleAlert size={17} /></div><strong>Input needed before running</strong><span>{inputHint}</span><button className="stdin-recovery-action" onClick={openStdin}>Enter input</button></div> : !result ? <div className="output-empty"><div className="empty-icon"><Play size={17} /></div><strong>Ready when you are</strong><span>Run your code to see its output here.</span></div> : <>{inputHint && <div className="stdin-recovery"><div><strong>Need to provide more input?</strong><span>{inputHint}</span></div><button className="stdin-recovery-action" onClick={openStdin}>Enter input</button></div>}{tab === "output" ? <pre>{result.stdout || (result.success ? "Program finished with no output." : result.stderr || result.exitDetail)}</pre> : <pre className={result.success ? "" : "stderr"}>{result.stderr || (result.success ? "No compiler messages." : result.exitDetail)}</pre>}</>}</div><div className="output-foot"><span><span className={result?.success ? "online-dot" : ""} />{busy ? "Run in progress" : result ? result.success ? `Finished · ${result.durationMs ?? "—"} ms` : "Compiler reported an error" : inputHint ? "Add the requested values to Standard input" : "Waiting for run"}</span><span className="powered">{result?.runner ? `POWERED BY ${result.runner.toUpperCase()}` : "HOSTED RUNNER"} <ExternalLink size={11} /></span></div></section></div>
    <footer className="universal-footer"><span><span className="footer-brand">esper.</span> <span>Code freely. Build carefully.</span></span><span className="footer-legal">Each run uses an isolated hosted toolchain.</span></footer>
  </main>;
}

function extension(id: string) {
  return ({ cpp: "cpp", c: "c", python: "py", javascript: "js", typescript: "ts", java: "java", go: "go", csharp: "cs", ruby: "rb", php: "php", kotlin: "kt", swift: "swift", haskell: "hs", lua: "lua", scala: "scala", r: "r", d: "d" } as Record<string, string>)[id] ?? id;
}
