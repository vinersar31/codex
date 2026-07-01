"use client";
import { type ReactNode } from "react";
import { signInWithGoogle, useAuthUser } from "@/hooks/useAuth";
import { isFirebaseConfigured } from "@/lib/firebase";

/**
 * Gates the dashboard behind Firebase Auth. Codex is a single shared knowledge
 * base, so any signed-in user sees the same graph; this simply ensures a
 * session exists (and an ID token is available for `/api/ingest`).
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuthUser();

  // Demo mode: no Firebase, no auth — render the dashboard directly.
  if (!isFirebaseConfigured) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-500">
        Connecting…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-4 text-center">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-100">Codex</h1>
          <p className="mt-2 max-w-sm text-sm text-zinc-400">
            A developer memory engine. Sign in to explore and grow your
            knowledge graph.
          </p>
        </div>
        <button
          onClick={() => void signInWithGoogle().catch(() => undefined)}
          className="rounded-md bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-900 hover:bg-white"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
