"use client";
import { useEffect } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { computeCommunities } from "@/lib/community";
import { buildSampleGraph } from "@/lib/sampleData";
import { useGraphStore } from "@/store/graphStore";
import {
  COLLECTIONS,
  type GraphEdge,
  type GraphNode,
  type NodeCategory,
} from "@/lib/types";

function toMillis(value: unknown): number | null {
  return value instanceof Timestamp ? value.toMillis() : null;
}

/**
 * Subscribes to the `nodes` and `edges` collections and mirrors them into the
 * Zustand store, recomputing Louvain communities on every change so the 3D
 * graph re-clusters in real time. Mount exactly once inside the authenticated
 * dashboard (Firestore rules require a signed-in user to read).
 */
export function useGraphSubscription() {
  const setNodes = useGraphStore((s) => s.setNodes);
  const setEdges = useGraphStore((s) => s.setEdges);
  const setCommunities = useGraphStore((s) => s.setCommunities);
  const markLoaded = useGraphStore((s) => s.markLoaded);

  useEffect(() => {
    // Demo mode: no Firebase configured — load the in-memory sample graph once.
    if (!db) {
      const { nodes, edges } = buildSampleGraph();
      setNodes(nodes);
      setEdges(edges);
      setCommunities(computeCommunities(nodes, edges));
      markLoaded("nodes");
      markLoaded("edges");
      return;
    }

    const nodesQuery = query(
      collection(db, COLLECTIONS.nodes),
      orderBy("createdAt", "desc"),
    );
    const edgesQuery = query(
      collection(db, COLLECTIONS.edges),
      orderBy("createdAt", "desc"),
    );

    const unsubscribeNodes = onSnapshot(nodesQuery, (snapshot) => {
      const nodes: GraphNode[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          title: typeof data.title === "string" ? data.title : "",
          content: typeof data.content === "string" ? data.content : "",
          category: (data.category as NodeCategory) ?? "note",
          tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
          metadata:
            data.metadata && typeof data.metadata === "object"
              ? (data.metadata as Record<string, unknown>)
              : {},
          embedding: Array.isArray(data.embedding)
            ? (data.embedding as number[])
            : null,
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        };
      });
      setNodes(nodes);
      setCommunities(
        computeCommunities(nodes, useGraphStore.getState().edges),
      );
      markLoaded("nodes");
    });

    const unsubscribeEdges = onSnapshot(edgesQuery, (snapshot) => {
      const edges: GraphEdge[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          source: typeof data.source === "string" ? data.source : "",
          target: typeof data.target === "string" ? data.target : "",
          type: typeof data.type === "string" ? data.type : "",
          weight: typeof data.weight === "number" ? data.weight : 1,
          createdAt: toMillis(data.createdAt),
        };
      });
      setEdges(edges);
      setCommunities(
        computeCommunities(useGraphStore.getState().nodes, edges),
      );
      markLoaded("edges");
    });

    return () => {
      unsubscribeNodes();
      unsubscribeEdges();
    };
  }, [setNodes, setEdges, setCommunities, markLoaded]);
}
