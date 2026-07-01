/**
 * The kinds of knowledge Codex stores. Kept as a small fixed taxonomy so that
 * nodes can be reliably grouped/coloured and matched for community linking.
 */
export type NodeCategory = "command" | "snippet" | "pattern" | "note";

export const NODE_CATEGORIES: readonly NodeCategory[] = [
  "command",
  "snippet",
  "pattern",
  "note",
] as const;

/**
 * A single knowledge entry as persisted in the Firestore `nodes` collection.
 * Timestamps are exposed to the app as epoch milliseconds so the model stays
 * serialisable (Zustand + react-force-graph both prefer plain data).
 */
export interface GraphNode {
  id: string;
  title: string;
  content: string;
  category: NodeCategory;
  tags: string[];
  metadata: Record<string, unknown>;
  /**
   * Reserved for future semantic linking. `null` until an embedding strategy
   * is enabled (see lib/linking.ts). Kept on the model so the schema is stable.
   */
  embedding: number[] | null;
  createdAt: number | null;
  updatedAt: number | null;
}

/**
 * A directed relationship between two nodes, persisted in the `edges`
 * collection. `type`/`weight` describe how/why the two nodes were linked.
 */
export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  weight: number;
  createdAt: number | null;
}

/**
 * A node enriched for rendering: `community` is assigned by the client-side
 * Louvain pass, and the optional x/y/z + fx/fy/fz fields are read and written
 * by the force-graph engine at runtime (fx/fy/fz pin a dragged node).
 */
export interface GraphNodeObject extends GraphNode {
  community: number;
  x?: number;
  y?: number;
  z?: number;
  fx?: number;
  fy?: number;
  fz?: number;
}

/**
 * A link for react-force-graph-3d. At runtime the library mutates `source`
 * and `target` from id strings into references to the resolved node objects,
 * hence the union type.
 */
export interface GraphLinkObject {
  id: string;
  source: string | GraphNodeObject;
  target: string | GraphNodeObject;
  type: string;
  weight: number;
}

/** The `{ nodes, links }` structure consumed by react-force-graph-3d. */
export interface GraphData {
  nodes: GraphNodeObject[];
  links: GraphLinkObject[];
}

/** Request body accepted by `POST /api/ingest`. */
export interface IngestRequest {
  title: string;
  content: string;
  category: NodeCategory;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/** Response returned by `POST /api/ingest`. */
export interface IngestResponse {
  node: GraphNode;
  edges: GraphEdge[];
}

/**
 * Shape of a node document as stored in Firestore (i.e. without the `id`,
 * which lives on the document reference). Useful for typing converters.
 */
export type NodeDocument = Omit<GraphNode, "id" | "createdAt" | "updatedAt">;
export type EdgeDocument = Omit<GraphEdge, "id" | "createdAt">;

/** Firestore path constants, shared by client listeners and the Admin writer. */
export const COLLECTIONS = {
  nodes: "nodes",
  edges: "edges",
} as const;
