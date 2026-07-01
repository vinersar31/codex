import type { GraphEdge, GraphNode, NodeCategory } from "./types";

/**
 * Shared demo dataset for Codex.
 *
 * Used in two places:
 *  - Demo mode (no Firebase configured): loaded straight into the client store
 *    so the dashboard is fully populated with an in-memory graph.
 *  - `scripts/seed.ts`: written to Firestore for a real first-run graph.
 *
 * The nodes deliberately share tags/categories so several communities form.
 */
export interface SampleNode {
  title: string;
  content: string;
  category: NodeCategory;
  tags: string[];
}

export const SAMPLE_NODES: SampleNode[] = [
  {
    title: "Undo last commit (keep changes)",
    content: "git reset --soft HEAD~1",
    category: "command",
    tags: ["git", "vcs"],
  },
  {
    title: "Prune dangling Docker images",
    content: "docker image prune -a --filter 'until=24h'",
    category: "command",
    tags: ["docker", "cleanup"],
  },
  {
    title: "Find large files",
    content: "find . -type f -size +100M -exec ls -lh {} \\;",
    category: "command",
    tags: ["shell", "cleanup"],
  },
  {
    title: "Kill process on a port",
    content: "npx kill-port 3000  # or: lsof -ti:3000 | xargs kill -9",
    category: "command",
    tags: ["shell", "node"],
  },
  {
    title: "useDebounce hook",
    content:
      "export function useDebounce<T>(value: T, delay = 300) {\n  const [v, setV] = useState(value);\n  useEffect(() => {\n    const id = setTimeout(() => setV(value), delay);\n    return () => clearTimeout(id);\n  }, [value, delay]);\n  return v;\n}",
    category: "snippet",
    tags: ["react", "typescript", "hooks"],
  },
  {
    title: "Typed async retry",
    content:
      "async function retry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {\n  try { return await fn(); }\n  catch (e) { if (tries <= 1) throw e; return retry(fn, tries - 1); }\n}",
    category: "snippet",
    tags: ["typescript", "async"],
  },
  {
    title: "Zustand slice",
    content:
      "export const useStore = create<State>()((set) => ({\n  count: 0,\n  inc: () => set((s) => ({ count: s.count + 1 })),\n}));",
    category: "snippet",
    tags: ["react", "typescript", "state"],
  },
  {
    title: "Repository pattern",
    content:
      "Isolate data access behind an interface (e.g. NodeRepository) so storage can change without touching domain logic. Mirrors how Codex hides Firestore behind lib/linking.ts.",
    category: "pattern",
    tags: ["architecture", "typescript"],
  },
  {
    title: "Optimistic UI updates",
    content:
      "Apply the expected result to local state immediately, then reconcile with the server response — roll back on failure. Pairs well with real-time listeners.",
    category: "pattern",
    tags: ["react", "architecture", "ux"],
  },
  {
    title: "Firestore composite indexes",
    content:
      "Any query combining a filter with orderBy on a different field needs a composite index. Codex ships firestore.indexes.json for its category/tag linking queries.",
    category: "note",
    tags: ["firebase", "database"],
  },
  {
    title: "Louvain community detection",
    content:
      "A modularity-optimising algorithm that partitions a graph into communities. Codex runs it client-side on every snapshot so clusters update in real time.",
    category: "note",
    tags: ["graph", "algorithm"],
  },
  {
    title: "Firebase Admin private keys in env",
    content:
      "Store the service-account private key with literal \\n escapes and restore them at runtime: key.replace(/\\\\n/g, '\\n').",
    category: "note",
    tags: ["firebase", "security"],
  },
];

export const CATEGORY_WEIGHT = 1;
export const TAG_WEIGHT = 2;
export const MAX_LINKS = 8;

interface Linkable {
  id: string;
  category: NodeCategory;
  tags: string[];
}

/**
 * Scores links from `node` to a set of `candidates` using the same category/tag
 * heuristic as the server-side `CategoryTagLinkStrategy`. Shared by the demo
 * store and the seed script so behaviour matches production.
 */
export function scoreLinks(
  node: Linkable,
  candidates: Linkable[],
): { targetId: string; type: string; weight: number }[] {
  const scored: { targetId: string; type: string; weight: number }[] = [];

  for (const prev of candidates) {
    if (prev.id === node.id) continue;
    const categoryMatch = prev.category === node.category;
    const overlap = prev.tags.filter((t) => node.tags.includes(t)).length;
    const weight = (categoryMatch ? CATEGORY_WEIGHT : 0) + overlap * TAG_WEIGHT;
    if (weight <= 0) continue;

    const type =
      categoryMatch && overlap > 0
        ? "category+tag-match"
        : overlap > 0
          ? "tag-match"
          : "category-match";
    scored.push({ targetId: prev.id, type, weight });
  }

  scored.sort((a, b) => b.weight - a.weight);
  return scored.slice(0, MAX_LINKS);
}

/**
 * Builds the full in-memory demo graph (client-friendly `GraphNode`/`GraphEdge`
 * objects with epoch-ms timestamps), linking each node to earlier ones.
 */
export function buildSampleGraph(): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const now = Date.now();

  const nodes: GraphNode[] = SAMPLE_NODES.map((node, index) => {
    const createdAt = now - (SAMPLE_NODES.length - index) * 60_000;
    return {
      id: `sample-${index + 1}`,
      title: node.title,
      content: node.content,
      category: node.category,
      tags: node.tags,
      metadata: { demo: true },
      embedding: null,
      createdAt,
      updatedAt: createdAt,
    };
  });

  const edges: GraphEdge[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (const suggestion of scoreLinks(nodes[i], nodes.slice(0, i))) {
      edges.push({
        id: `sample-edge-${edges.length + 1}`,
        source: nodes[i].id,
        target: suggestion.targetId,
        type: suggestion.type,
        weight: suggestion.weight,
        createdAt: now,
      });
    }
  }

  return { nodes, edges };
}
