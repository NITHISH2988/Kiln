import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Playground } from "@/components/playground";
import { LanguageHub, type Language } from "@/components/language-hub";
import { UniversalPlayground } from "@/components/universal-playground";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Esper — Online Code Compiler for 33 Languages" },
      { name: "description", content: "Run code online in C++, Java, Python, JavaScript, Rust, and 28 more languages. Start from a runnable example, provide input, and view program output beside your editor." },
      { property: "og:title", content: "Esper — Online Code Compiler for 33 Languages" },
      { property: "og:description", content: "Run code online in C++, Java, Python, JavaScript, Rust, and 28 more languages. Start from an example, provide input, and see output beside your editor." },
      { property: "og:url", content: "https://www.esper.in/" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Esper" },
      { name: "twitter:title", content: "Esper — Online Code Compiler for 33 Languages" },
      { name: "twitter:description", content: "Run code in 33 language workspaces. Start from an example, add input, and see output beside your editor." },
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
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Esper",
        url: "https://www.esper.in/",
        description: "An online code workspace with 33 programming language workspaces, runnable examples, and side-by-side program output.",
        inLanguage: "en",
      }) }} />
      <LanguageHub onSelect={setLanguage} />
    </>
  );
}
