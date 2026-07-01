"use client";
import { useMemo } from "react";
import { useGraphStore } from "@/store/graphStore";
import { CATEGORY_ACCENT, communityColor } from "@/lib/colors";
import type { GraphNode } from "@/lib/types";

function formatTime(ms: number | null): string {
  if (!ms) return "just now";
  return new Date(ms).toLocaleString();
}

export function NodeDetailsPanel() {
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const communities = useGraphStore((s) => s.communities);
  const setSelectedNodeId = useGraphStore((s) => s.setSelectedNodeId);

  const node = useMemo<GraphNode | null>(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const connections = useMemo(() => {
    if (!selectedNodeId) return [];
    const byId = new Map(nodes.map((n) => [n.id, n]));
    return edges
      .filter((e) => e.source === selectedNodeId || e.target === selectedNodeId)
      .map((e) => {
        const otherId = e.source === selectedNodeId ? e.target : e.source;
        return { edge: e, other: byId.get(otherId) ?? null };
      })
      .filter((c): c is { edge: (typeof edges)[number]; other: GraphNode } =>
        Boolean(c.other),
      );
  }, [edges, nodes, selectedNodeId]);

  if (!node) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-zinc-500">
        <div className="text-2xl">◎</div>
        <p>Select a node in the graph to inspect its content and links.</p>
      </div>
    );
  }

  const accent =
    CATEGORY_ACCENT[node.category] ??
    communityColor(communities[node.id] ?? 0);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span
            className="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
            style={{ backgroundColor: `${accent}22`, color: accent }}
          >
            {node.category}
          </span>
          <h2 className="mt-2 break-words text-lg font-semibold text-zinc-100">
            {node.title}
          </h2>
        </div>
        <button
          onClick={() => setSelectedNodeId(null)}
          className="shrink-0 rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
          aria-label="Close details"
        >
          ✕
        </button>
      </div>

      <pre className="whitespace-pre-wrap break-words rounded-lg bg-zinc-900 p-3 font-mono text-sm text-zinc-200">
        {node.content}
      </pre>

      {node.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {node.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="text-xs text-zinc-500">Added {formatTime(node.createdAt)}</div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Linked nodes ({connections.length})
        </h3>
        {connections.length === 0 ? (
          <p className="text-sm text-zinc-500">No links yet.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {connections.map(({ edge, other }) => (
              <li key={edge.id}>
                <button
                  onClick={() => setSelectedNodeId(other.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-md bg-zinc-900 px-3 py-2 text-left hover:bg-zinc-800"
                >
                  <span className="truncate text-sm text-zinc-200">
                    {other.title}
                  </span>
                  <span className="shrink-0 text-[10px] uppercase text-zinc-500">
                    {edge.type}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
