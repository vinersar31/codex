"use client";
import { useMemo } from "react";
import { useGraphStore } from "@/store/graphStore";
import { CATEGORY_ACCENT } from "@/lib/colors";

function timeAgo(ms: number | null): string {
  if (!ms) return "just now";
  const mins = Math.floor((Date.now() - ms) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function HistoryFeed() {
  const nodes = useGraphStore((s) => s.nodes);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useGraphStore((s) => s.setSelectedNodeId);

  const recent = useMemo(
    () =>
      [...nodes]
        .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
        .slice(0, 24),
    [nodes],
  );

  if (recent.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        No entries yet. Ingest your first snippet to seed the graph.
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {recent.map((node) => {
        const accent = CATEGORY_ACCENT[node.category] ?? "#a1a1aa";
        const active = node.id === selectedNodeId;
        return (
          <li key={node.id}>
            <button
              onClick={() => setSelectedNodeId(node.id)}
              className={`flex w-full flex-col gap-1 rounded-lg border p-3 text-left transition-colors ${
                active
                  ? "border-zinc-500 bg-zinc-800"
                  : "border-zinc-800 bg-zinc-900 hover:border-zinc-700 hover:bg-zinc-800/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase"
                  style={{ backgroundColor: `${accent}22`, color: accent }}
                >
                  {node.category}
                </span>
                <span className="text-[10px] text-zinc-500">
                  {timeAgo(node.createdAt)}
                </span>
              </div>
              <span className="truncate text-sm font-medium text-zinc-100">
                {node.title}
              </span>
              <span className="line-clamp-2 text-xs text-zinc-400">
                {node.content}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
