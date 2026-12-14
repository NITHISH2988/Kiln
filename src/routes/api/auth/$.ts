import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/lib/auth/server";

/** Route all Better Auth endpoints through the deployed app origin. */
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => auth.handler(request),
      POST: ({ request }) => auth.handler(request),
    },
  },
});
