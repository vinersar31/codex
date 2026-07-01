"use client";
import dynamic from "next/dynamic";

// Codex's UI depends on the Firebase client SDK (Auth + Firestore), which is
// browser-only. Loading the dashboard with ssr:false keeps that SDK out of
// server rendering entirely, so it never initialises on the server (and the
// build never needs real credentials to prerender this route).
const Dashboard = dynamic(() => import("@/components/Dashboard"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-500">
      Loading Codex…
    </div>
  ),
});

export default function DashboardPage() {
  return <Dashboard />;
}
