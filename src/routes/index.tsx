import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Playground } from "@/components/playground";
import { LanguageHub, type Language } from "@/components/language-hub";
import { UniversalPlayground } from "@/components/universal-playground";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Esper — Online Code Compiler for 33 Languages" },
      { name: "description", content: "Write and run code online in 33 programming languages. Try examples, edit in a syntax-aware editor, and see output beside your code. No setup required." },
      { name: "theme-color", content: "#090713" },
    ],
    links: [{ rel: "canonical", href: "https://www.esper.in/" }],
  }),
  component: Home,
});

function Home() {
  const [language, setLanguage] = useState<Language | null>(null);
  return language ? (
    language.id === "rust" ? <Playground onBack={() => setLanguage(null)} /> : <UniversalPlayground language={language} onBack={() => setLanguage(null)} />
  ) : (
    <LanguageHub onSelect={setLanguage} />
  );
}
