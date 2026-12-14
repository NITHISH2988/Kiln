import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/login-page";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Esper" },
      { name: "description", content: "Sign in to your Esper coding workspace." },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#090713" },
    ],
  }),
  component: LoginPage,
});
