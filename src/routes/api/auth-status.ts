import { createFileRoute } from "@tanstack/react-router";
import { authConfigured } from "@/lib/auth/server";

const hasPersistentDatabase = Boolean(process.env.DATABASE_URL?.trim());
const isVercelRuntime = process.env.VERCEL === "1";

/** Expose readiness only; never send provider IDs, secrets, or database details. */
export const Route = createFileRoute("/api/auth-status")({
  server: {
    handlers: {
      GET: () =>
        Response.json({
          enabled: authConfigured && (!isVercelRuntime || hasPersistentDatabase),
        }, { headers: { "cache-control": "no-store" } }),
    },
  },
});
