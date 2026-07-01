import { create } from "zustand";
import { computeCommunities } from "@/lib/community";
import { scoreLinks } from "@/lib/sampleData";
import type { GraphEdge, GraphNode, IngestRequest } from "@/lib/types";

/**
 * Central client-side store for the graph. It holds the raw nodes and edges
 * streamed from Firestore, the Louvain community assignment, and the current
 * selection. Rendering data for react-force-graph-3d is derived from this in
 * GraphCanvas so that node object identity (and therefore 3D positions) is
 * preserved across real-time updates.
 */
interface GraphState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  communities: Record<string, number>;
  selectedNodeId: string | null;
  nodesLoaded: boolean;
  edgesLoaded: boolean;

  setNodes: (nodes: GraphNode[]) => void;
  setEdges: (edges: GraphEdge[]) => void;
  setCommunities: (communities: Record<string, number>) => void;
  setSelectedNodeId: (id: string | null) => void;
  markLoaded: (which: "nodes" | "edges") => void;
  /** Add a node locally (demo mode) with auto-generated links + communities. */
  ingestLocalNode: (input: IngestRequest) => void;
}

export const useGraphStore = create<GraphState>()((set, get) => ({
  nodes: [],
  edges: [],
  communities: {},
  selectedNodeId: null,
  nodesLoaded: false,
  edgesLoaded: false,

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  setCommunities: (communities) => set({ communities }),
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  markLoaded: (which) =>
    set(which === "nodes" ? { nodesLoaded: true } : { edgesLoaded: true }),

  ingestLocalNode: (input) => {
    const state = get();
    const now = Date.now();
    const id = `local-${now}-${Math.random().toString(36).slice(2, 7)}`;
    const node: GraphNode = {
      id,
      title: input.title,
      content: input.content,
      category: input.category,
      tags: input.tags ?? [],
      metadata: { demo: true },
      embedding: null,
      createdAt: now,
      updatedAt: now,
    };
    const newEdges: GraphEdge[] = scoreLinks(node, state.nodes).map(
      (suggestion, index) => ({
        id: `local-edge-${now}-${index}`,
        source: id,
        target: suggestion.targetId,
        type: suggestion.type,
        weight: suggestion.weight,
        createdAt: now,
      }),
    );
    const nodes = [node, ...state.nodes];
    const edges = [...state.edges, ...newEdges];
    set({ nodes, edges, communities: computeCommunities(nodes, edges) });
  },
}));
