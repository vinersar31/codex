"use client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import type {
  ForceGraphProps,
  LinkObject,
  NodeObject,
} from "react-force-graph-3d";
import { useGraphStore } from "@/store/graphStore";
import { communityColor } from "@/lib/colors";
import type {
  GraphData,
  GraphLinkObject,
  GraphNodeObject,
} from "@/lib/types";

// react-force-graph-3d touches `window`/WebGL, so it must never run on the
// server. next/dynamic with ssr:false handles that; the cast restores the
// accurate prop typing that dynamic() erases for a generic component.
const ForceGraph3D = dynamic(() => import("react-force-graph-3d"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-sm text-zinc-500">
      Loading 3D graph…
    </div>
  ),
}) as unknown as ComponentType<ForceGraphProps>;

/** Resolve a link endpoint (which the engine may mutate into a node object). */
function endpointId(end: LinkObject["source"]): string {
  if (end && typeof end === "object") return String(end.id ?? "");
  return String(end ?? "");
}

export function GraphCanvas() {
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const communities = useGraphStore((s) => s.communities);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useGraphStore((s) => s.setSelectedNodeId);

  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  // A stable render object per node id lets the force engine keep existing
  // positions across real-time updates, so only new nodes are drawn in and the
  // layout re-clusters organically instead of resetting. The cache is only
  // touched inside effects, never during render.
  const nodeCache = useRef<Map<string, GraphNodeObject>>(new Map());
  const [graphData, setGraphData] = useState<GraphData>({
    nodes: [],
    links: [],
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setSize({ width: rect.width, height: rect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const cache = nodeCache.current;
    const liveIds = new Set(nodes.map((n) => n.id));

    for (const id of Array.from(cache.keys())) {
      if (!liveIds.has(id)) cache.delete(id);
    }

    const renderNodes: GraphNodeObject[] = nodes.map((node) => {
      const community = communities[node.id] ?? 0;
      const existing = cache.get(node.id);
      if (existing) {
        Object.assign(existing, node, { community });
        return existing;
      }
      const created: GraphNodeObject = { ...node, community };
      cache.set(node.id, created);
      return created;
    });

    const renderLinks: GraphLinkObject[] = edges
      .filter((e) => liveIds.has(e.source) && liveIds.has(e.target))
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: e.type,
        weight: e.weight,
      }));

    setGraphData({ nodes: renderNodes, links: renderLinks });
  }, [nodes, edges, communities]);

  const isHighlighted = (link: LinkObject): boolean =>
    !!selectedNodeId &&
    (endpointId(link.source) === selectedNodeId ||
      endpointId(link.target) === selectedNodeId);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      {size.width > 0 && (
        <ForceGraph3D
          width={size.width}
          height={size.height}
          graphData={graphData}
          backgroundColor="#09090b"
          showNavInfo={false}
          nodeRelSize={4}
          nodeOpacity={0.95}
          nodeResolution={16}
          nodeLabel={(node: NodeObject) => String(node.title ?? "")}
          nodeVal={(node: NodeObject) =>
            String(node.id) === selectedNodeId ? 8 : 2
          }
          nodeColor={(node: NodeObject) =>
            String(node.id) === selectedNodeId
              ? "#f4f4f5"
              : communityColor(Number(node.community ?? 0))
          }
          linkColor={(link: LinkObject) =>
            isHighlighted(link) ? "#f4f4f5" : "#3f3f46"
          }
          linkWidth={(link: LinkObject) => (isHighlighted(link) ? 1.5 : 0.5)}
          linkOpacity={0.5}
          linkDirectionalParticles={(link: LinkObject) =>
            isHighlighted(link) ? 3 : 0
          }
          linkDirectionalParticleWidth={1.5}
          onNodeClick={(node: NodeObject) =>
            setSelectedNodeId(String(node.id))
          }
          onNodeDragEnd={(node: NodeObject) => {
            // Pin the node where it was dropped.
            node.fx = node.x;
            node.fy = node.y;
            node.fz = node.z;
          }}
          onBackgroundClick={() => setSelectedNodeId(null)}
        />
      )}
    </div>
  );
}
