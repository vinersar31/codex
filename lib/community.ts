import Graph from "graphology";
import louvain from "graphology-communities-louvain";
import type { GraphEdge, GraphNode } from "./types";

/**
 * Assigns a community id to every node using the Louvain modularity algorithm.
 *
 * This runs client-side on every Firestore snapshot so the 3D graph re-clusters
 * in real time as new nodes and edges arrive (no server round-trip, no write
 * amplification). Returns a map of `nodeId -> community index`.
 *
 * Before any edges exist, Louvain would collapse everything into a single
 * community; to keep colours meaningful early on we instead give each isolated
 * node its own community.
 */
export function computeCommunities(
  nodes: Pick<GraphNode, "id">[],
  edges: Pick<GraphEdge, "source" | "target" | "weight">[],
): Record<string, number> {
  if (nodes.length === 0) return {};

  const graph = new Graph({
    type: "undirected",
    multi: false,
    allowSelfLoops: false,
  });

  for (const node of nodes) {
    if (!graph.hasNode(node.id)) graph.addNode(node.id);
  }

  for (const edge of edges) {
    // Ignore dangling or duplicate edges so graphology never throws.
    if (!graph.hasNode(edge.source) || !graph.hasNode(edge.target)) continue;
    if (edge.source === edge.target) continue;
    if (graph.hasEdge(edge.source, edge.target)) continue;
    graph.addEdge(edge.source, edge.target, { weight: edge.weight ?? 1 });
  }

  // `graph.size` is the edge count in graphology.
  if (graph.size === 0) {
    const isolated: Record<string, number> = {};
    nodes.forEach((node, index) => {
      isolated[node.id] = index;
    });
    return isolated;
  }

  return louvain(graph, { getEdgeWeight: "weight" });
}
