import { describe, expect, it } from "vitest";
import { buildSampleGraph, SAMPLE_NODES } from "@/lib/sampleData";

describe("buildSampleGraph", () => {
  it("produces one node per sample entry with unique ids", () => {
    const { nodes } = buildSampleGraph();
    expect(nodes).toHaveLength(SAMPLE_NODES.length);
    expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
  });

  it("only links edges between existing, distinct nodes", () => {
    const { nodes, edges } = buildSampleGraph();
    const ids = new Set(nodes.map((n) => n.id));

    expect(edges.length).toBeGreaterThan(0);
    for (const edge of edges) {
      expect(ids.has(edge.source)).toBe(true);
      expect(ids.has(edge.target)).toBe(true);
      expect(edge.source).not.toBe(edge.target);
    }
  });

  it("gives every node a numeric timestamp and null embedding", () => {
    const { nodes } = buildSampleGraph();
    for (const node of nodes) {
      expect(typeof node.createdAt).toBe("number");
      expect(node.embedding).toBeNull();
    }
  });
});
