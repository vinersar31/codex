import "server-only";
import type { Firestore } from "firebase-admin/firestore";
import { COLLECTIONS, type NodeCategory } from "./types";

/** A proposed edge from the freshly-ingested node to an existing node. */
export interface LinkSuggestion {
  targetId: string;
  type: string;
  weight: number;
}

/** The minimal view of the new node needed to find related predecessors. */
export interface NewNodeInput {
  id: string;
  category: NodeCategory;
  tags: string[];
}

/**
 * Pluggable strategy for deciding which existing nodes a new node links to.
 *
 * The shipped implementation is a lightweight category/tag heuristic. A future
 * `EmbeddingLinkStrategy` can implement this same interface using the
 * `embedding` field on nodes (cosine similarity / vector search) without
 * changing the ingest route — just swap `defaultLinkStrategy`.
 */
export interface LinkStrategy {
  suggestLinks(db: Firestore, node: NewNodeInput): Promise<LinkSuggestion[]>;
}

const CATEGORY_WEIGHT = 1;
const TAG_WEIGHT = 2;
const MAX_LINKS = 8;
const CANDIDATE_LIMIT = 50;

/**
 * Links a new node to recent predecessors that share its category or overlap
 * on tags. Scores combine a flat category-match bonus with a per-shared-tag
 * bonus, then keeps the strongest `MAX_LINKS` connections.
 */
export class CategoryTagLinkStrategy implements LinkStrategy {
  async suggestLinks(
    db: Firestore,
    node: NewNodeInput,
  ): Promise<LinkSuggestion[]> {
    const scores = new Map<string, { category: boolean; tagOverlap: number }>();

    // 1) Recent nodes in the same category.
    const categorySnap = await db
      .collection(COLLECTIONS.nodes)
      .where("category", "==", node.category)
      .orderBy("createdAt", "desc")
      .limit(CANDIDATE_LIMIT)
      .get();

    for (const doc of categorySnap.docs) {
      if (doc.id === node.id) continue;
      const entry = scores.get(doc.id) ?? { category: false, tagOverlap: 0 };
      entry.category = true;
      scores.set(doc.id, entry);
    }

    // 2) Recent nodes sharing at least one tag (array-contains-any caps at 10).
    if (node.tags.length > 0) {
      const tagSnap = await db
        .collection(COLLECTIONS.nodes)
        .where("tags", "array-contains-any", node.tags.slice(0, 10))
        .orderBy("createdAt", "desc")
        .limit(CANDIDATE_LIMIT)
        .get();

      for (const doc of tagSnap.docs) {
        if (doc.id === node.id) continue;
        const data = doc.data() as { tags?: string[] };
        const overlap = (data.tags ?? []).filter((t) =>
          node.tags.includes(t),
        ).length;
        const entry = scores.get(doc.id) ?? { category: false, tagOverlap: 0 };
        entry.tagOverlap = Math.max(entry.tagOverlap, overlap);
        scores.set(doc.id, entry);
      }
    }

    const suggestions: LinkSuggestion[] = [];
    for (const [targetId, s] of scores) {
      const weight =
        (s.category ? CATEGORY_WEIGHT : 0) + s.tagOverlap * TAG_WEIGHT;
      if (weight <= 0) continue;

      const type =
        s.category && s.tagOverlap > 0
          ? "category+tag-match"
          : s.tagOverlap > 0
            ? "tag-match"
            : "category-match";

      suggestions.push({ targetId, type, weight });
    }

    suggestions.sort((a, b) => b.weight - a.weight);
    return suggestions.slice(0, MAX_LINKS);
  }
}

/**
 * The active linking strategy. Swap this for an embedding-based strategy later
 * without touching `/api/ingest`.
 */
export const defaultLinkStrategy: LinkStrategy = new CategoryTagLinkStrategy();
