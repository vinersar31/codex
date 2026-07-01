import { describe, expect, it } from "vitest";
import { computeCommunities } from "@/lib/community";

type Node = { id: string };
type Edge = { source: string; target: string; weight: number };

describe("computeCommunities", () => {
  it("returns an empty map when there are no nodes", () => {
    expect(computeCommunities([], [])).toEqual({});
  });

  it("gives each isolated node its own community when there are no edges", () => {
    const nodes: Node[] = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const result = computeCommunities(nodes, []);

    expect(Object.keys(result).sort()).toEqual(["a", "b", "c"]);
    expect(new Set(Object.values(result)).size).toBe(3);
  });

  it("groups densely connected nodes into the same community", () => {
    // Two triangles (strong intra-links) joined by a single weak bridge edge.
    const nodes: Node[] = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id }));
    const edges: Edge[] = [
      { source: "a", target: "b", weight: 10 },
      { source: "b", target: "c", weight: 10 },
      { source: "c", target: "a", weight: 10 },
      { source: "d", target: "e", weight: 10 },
      { source: "e", target: "f", weight: 10 },
      { source: "f", target: "d", weight: 10 },
      { source: "c", target: "d", weight: 1 }, // weak bridge
    ];

    const result = computeCommunities(nodes, edges);

    expect(result.a).toBe(result.b);
    expect(result.b).toBe(result.c);
    expect(result.d).toBe(result.e);
    expect(result.e).toBe(result.f);
    expect(result.a).not.toBe(result.d);
  });

  it("ignores dangling edges whose endpoints are missing", () => {
    const nodes: Node[] = [{ id: "a" }, { id: "b" }];
    const edges: Edge[] = [
      { source: "a", target: "b", weight: 1 },
      { source: "a", target: "ghost", weight: 1 },
    ];

    expect(() => computeCommunities(nodes, edges)).not.toThrow();
    expect(computeCommunities(nodes, edges).a).toBe(
      computeCommunities(nodes, edges).b,
    );
  });

  it("ignores duplicate and self-referential edges", () => {
    const nodes: Node[] = [{ id: "a" }, { id: "b" }];
    const edges: Edge[] = [
      { source: "a", target: "b", weight: 1 },
      { source: "a", target: "b", weight: 1 },
      { source: "a", target: "a", weight: 1 },
    ];

    expect(() => computeCommunities(nodes, edges)).not.toThrow();
  });
});
