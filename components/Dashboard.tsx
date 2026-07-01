"use client";
import { AuthGate } from "@/components/AuthGate";
import { GraphCanvas } from "@/components/GraphCanvas";
import { HistoryFeed } from "@/components/HistoryFeed";
import { IngestForm } from "@/components/IngestForm";
import { NodeDetailsPanel } from "@/components/NodeDetailsPanel";
import { signOutUser, useAuthUser } from "@/hooks/useAuth";
import { useGraphSubscription } from "@/hooks/useGraphSubscription";
import { useGraphStore } from "@/store/graphStore";
import { isFirebaseConfigured } from "@/lib/firebase";

function DashboardShell() {
  // Start the real-time Firestore listeners (nodes + edges -> store + Louvain).
  useGraphSubscription();

  const { user } = useAuthUser();
  const nodeCount = useGraphStore((s) => s.nodes.length);
  const edgeCount = useGraphStore((s) => s.edges.length);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-semibold">Codex</h1>
          <span className="text-xs text-zinc-500">
            {nodeCount} nodes · {edgeCount} links
          </span>
          {!isFirebaseConfigured && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-400">
              Demo
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isFirebaseConfigured ? (
            <>
              {user?.email && (
                <span className="hidden text-xs text-zinc-500 sm:inline">
                  {user.email}
                </span>
              )}
              <button
                onClick={() => void signOutUser()}
                className="rounded-md border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-900"
              >
                Sign out
              </button>
            </>
          ) : (
            <span className="hidden text-xs text-zinc-500 sm:inline">
              In-memory demo · configure Firebase to persist
            </span>
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-4 lg:flex-row">
        <section className="relative h-[60vh] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40 lg:h-[72vh] lg:flex-1">
          <GraphCanvas />
        </section>

        <aside className="flex w-full flex-col gap-4 lg:h-[72vh] lg:w-96">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40">
            <IngestForm />
          </div>
          <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            <NodeDetailsPanel />
          </div>
        </aside>
      </main>

      <section className="border-t border-zinc-800 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Recent history
        </h2>
        <HistoryFeed />
      </section>
    </div>
  );
}

export default function Dashboard() {
  return (
    <AuthGate>
      <DashboardShell />
    </AuthGate>
  );
}
