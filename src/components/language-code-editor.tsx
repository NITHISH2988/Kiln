import { useEffect, useRef } from "react";
import { autocompletion, closeBrackets, closeBracketsKeymap, nextSnippetField, snippetCompletion, type CompletionContext } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, StreamLanguage, syntaxHighlighting, LanguageDescription } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { Decoration, EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { languages } from "@codemirror/language-data";
import { languageCompletions } from "@/lib/language-completions";
import type { LanguageCompletion } from "@/lib/language-completions";

const kilnHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#eef3f8", fontWeight: "500" },
  { tag: [tags.string, tags.special(tags.string), tags.character], color: "#b8d69a" },
  { tag: tags.comment, color: "#647586", fontStyle: "italic" },
  { tag: [tags.number, tags.bool, tags.null], color: "#d6a6e8" },
  { tag: [tags.function(tags.variableName), tags.macroName], color: "#85c9e8" },
  { tag: [tags.variableName, tags.propertyName], color: "#e3c58c" },
  { tag: [tags.typeName, tags.className, tags.namespace], color: "#c8b5ff" },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: "#a9b6c8" },
]);

const languageNames: Record<string, string> = {
  bash: "Shell", csharp: "C#", lisp: "Common Lisp", "lazy-k": "Scheme", vimscript: "Text",
};

const fallbackKeywords: Record<string, Set<string>> = {
  elixir: new Set("def defp defmodule do end fn case cond if else unless receive try catch rescue after with when import alias use require true false nil and or not".split(" ")),
  "lazy-k": new Set(["S", "K", "I", "Y", "B", "C", "W"]),
  nim: new Set("proc func method iterator template macro type let var const if elif else case of while for in block break continue return yield try except finally raise defer discard import from include export as static when object ref ptr tuple enum array seq set openarray string int float bool true false nil".split(" ")),
  pony: new Set("actor class primitive trait interface type new be fun let var if else elseif then end while repeat until for in do match case try with where recover iso trn ref val box tag true false None".split(" ")),
  vimscript: new Set("function function! endfunction let const var if elseif else endif for endfor while endwhile return call echo echomsg execute set map nnoremap inoremap augroup autocmd command! lua true false".split(" ")),
  zig: new Set("const var fn pub extern export inline noinline comptime if else switch while for loop break continue return defer errdefer try catch throw struct enum union opaque packed align async await suspend resume cancel true false null undefined unreachable anytype anyerror".split(" ")),
};

function fallbackMode(id: string): Extension {
  const keywords = fallbackKeywords[id] ?? new Set<string>();
  return StreamLanguage.define({
    tokenTable: { keyword: tags.keyword, string: tags.string, comment: tags.comment, number: tags.number, function: tags.function(tags.variableName), type: tags.typeName, operator: tags.operator, punctuation: tags.punctuation, variable: tags.variableName },
    token(stream) {
      if (stream.eatSpace()) return null;
      if ((id === "vimscript" && stream.sol() && stream.match(/\s*".*/)) || stream.match(/\/\/.*|#.*|--.*/)) return "comment";
      const quote = stream.peek();
      if (quote === "\"" || quote === "'" || (id === "zig" && quote === "`")) {
        stream.next();
        let escaped = false;
        while (!stream.eol()) {
          const char = stream.next();
          if (char === quote && !escaped) break;
          escaped = char === "\\" && !escaped;
        }
        return "string";
      }
      if (stream.match(/\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/)) return "number";
      if (stream.match(/[\p{L}_$][\p{L}\p{N}_$!?]*/u)) {
        const word = stream.current();
        if (keywords.has(word)) return "keyword";
        if (/^[A-Z]/.test(word)) return "type";
        if (stream.match(/^\s*(?=\()/, false)) return "function";
        return "variable";
      }
      if (stream.match(/[{}()[\].,:;]/)) return "punctuation";
      if (stream.match(/[+*%=&|!<>~^?\\/-]+/)) return "operator";
      stream.next();
      return null;
    },
  });
}

function resolveLanguage(id: string): Promise<Extension> {
  if (["lazy-k", "vimscript", "nim", "pony", "zig", "elixir"].includes(id)) return Promise.resolve(fallbackMode(id));
  const name = languageNames[id] ?? ({ javascript: "JavaScript", typescript: "TypeScript", python: "Python", sql: "SQL", c: "C", cpp: "C++", java: "Java", go: "Go", rust: "Rust" } as Record<string, string>)[id] ?? id;
  const description = LanguageDescription.matchLanguageName(languages, name, false);
  return description ? description.load() : Promise.resolve(fallbackMode(id));
}

function completionSource(items: LanguageCompletion[]) {
  const options = items.map((item) => snippetCompletion(item.insertText, {
    label: item.label,
    type: item.kind,
    detail: item.detail,
    info: item.documentation,
  }));
  return (context: CompletionContext) => {
    // Offer completions as soon as a user starts a token, but never open the
    // full catalog just because the cursor is sitting after whitespace.
    const word = context.matchBefore(/[\w:!.]+/);
    if ((!word || !word.text) && !context.explicit) return null;
    const prefix = word?.text.toLowerCase() ?? "";
    const matches = options.filter((option) => option.label.toLowerCase().startsWith(prefix));
    return matches.length ? { from: word?.from ?? context.pos, options: matches, validFor: /[\w:!.]*/ } : null;
  };
}

export function LanguageCodeEditor({
  languageId,
  languageName,
  value,
  onChange,
  onRun,
  processingLine = -1,
}: {
  languageId: string;
  languageName: string;
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  processingLine?: number;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const valueRef = useRef(value);
  const processing = useRef(new Compartment());
  const language = useRef(new Compartment());
  onChangeRef.current = onChange;
  onRunRef.current = onRun;
  valueRef.current = value;

  useEffect(() => {
    const parent = parentRef.current;
    if (!parent) return;
    const items = languageCompletions[languageId] ?? [];
    const view = new EditorView({
      parent,
      state: EditorState.create({
        doc: valueRef.current,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          drawSelection(),
          history(),
          indentOnInput(),
          indentUnit.of("    "),
          EditorState.tabSize.of(4),
          bracketMatching(),
          closeBrackets(),
          autocompletion({
            override: [completionSource(items)],
            maxRenderedOptions: 6,
            activateOnTyping: true,
            selectOnOpen: false,
            closeOnBlur: true,
            icons: false,
          }),
          syntaxHighlighting(kilnHighlight),
          language.current.of([]),
          processing.current.of([]),
          keymap.of([
            { key: "Mod-Enter", run: () => { onRunRef.current(); return true; } },
            indentWithTab,
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            { key: "Tab", run: nextSnippetField },
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          }),
          EditorView.contentAttributes.of({
            "aria-label": `${languageName} source code`,
            autocapitalize: "off",
            autocorrect: "off",
            spellcheck: "false",
          }),
          EditorView.lineWrapping,
          EditorView.theme({
            "&": { height: "100%", backgroundColor: "transparent", color: "#c8d5df", fontSize: "12px" },
            ".cm-scroller": { fontFamily: '"DM Mono", monospace', lineHeight: "1.8", overflow: "auto" },
            ".cm-content": { padding: "18px 18px 35px", caretColor: "#c0adff" },
            ".cm-gutters": { backgroundColor: "transparent", color: "#455565", border: "0" },
            ".cm-activeLine": { backgroundColor: "#ffffff08" },
            ".cm-activeLineGutter": { backgroundColor: "transparent", color: "#95a4b4" },
            "&.cm-focused": { outline: "none" },
            ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#b7f35b" },
            "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "#b7f35b2e" },
            ".cm-tooltip-autocomplete": {
              backgroundColor: "#171326f2",
              color: "#f3efff",
              border: "1px solid #8c6ce65c",
              borderRadius: "10px",
              boxShadow: "0 12px 32px #09051080",
              maxWidth: "min(300px, calc(100vw - 32px))",
              overflow: "hidden",
              backdropFilter: "blur(14px)",
            },
            ".cm-tooltip-autocomplete ul": { fontFamily: '"DM Mono", monospace', maxHeight: "176px" },
            ".cm-tooltip-autocomplete ul li": { padding: "5px 9px", lineHeight: "1.4", fontSize: "11px" },
            ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "#7956d833", color: "#fff" },
            ".cm-completionLabel": { color: "#f3efff" },
            ".cm-completionDetail": { color: "#a99cc8", fontStyle: "normal", marginLeft: "8px" },
            ".cm-processing-line": { backgroundColor: "#b7f35b12" },
            ".cm-processing-gutter": { color: "#b7f35b", textShadow: "0 0 10px #b7f359aa" },
          }, { dark: true }),
        ],
      }),
    });
    viewRef.current = view;
    let active = true;
    void resolveLanguage(languageId).then((support) => {
      if (active && viewRef.current === view) view.dispatch({ effects: language.current.reconfigure(support) });
    }).catch(() => {
      if (active && viewRef.current === view) view.dispatch({ effects: language.current.reconfigure(fallbackMode(languageId)) });
    });
    return () => { active = false; view.destroy(); viewRef.current = null; };
  }, [languageId, languageName]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    let decorations = Decoration.none;
    if (processingLine >= 0 && processingLine < view.state.doc.lines) {
      const line = view.state.doc.line(processingLine + 1);
      decorations = Decoration.set([Decoration.line({ class: "cm-processing-line" }).range(line.from)]);
    }
    view.dispatch({ effects: processing.current.reconfigure(EditorView.decorations.of(decorations)) });
  }, [processingLine, value]);

  return <div ref={parentRef} className="language-code-editor" />;
}
