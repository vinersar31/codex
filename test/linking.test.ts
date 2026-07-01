import { describe, expect, it } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
import { CategoryTagLinkStrategy } from "@/lib/linking";

interface Row {
  id: string;
  category: string;
  tags: string[];
  createdAt: number;
}

/**
 * Minimal in-memory fake of the Admin Firestore query builder, supporting the
 * `.collection().where().orderBy().limit().get()` chain used by the strategy.
 */
function fakeDb(rows: Row[]): Firestore {
  const collection = () => {
    const filters: { field: string; op: string; value: unknown }[] = [];
    const builder = {
      where(field: string, op: string, value: unknown) {
        filters.push({ field, op, value });
        return builder;
      },
      orderBy() {
        return builder;
      },
      limit() {
        return builder;
      },
      async get() {
        let docs = rows.slice();
        for (const f of filters) {
          if (f.op === "==") {
            docs = docs.filter(
              (d) => (d as Record<string, unknown>)[f.field] === f.value,
            );
          } else if (f.op === "array-contains-any") {
            const wanted = f.value as string[];
            docs = docs.filter((d) => d.tags.some((t) => wanted.includes(t)));
          }
        }
        return { docs: docs.map((d) => ({ id: d.id, data: () => d })) };
      },
    };
    return builder;
  };

  return { collection } as unknown as Firestore;
}

const strategy = new CategoryTagLinkStrategy();

describe("CategoryTagLinkStrategy", () => {
  it("links to a same-category predecessor with the category weight", async () => {
    const db = fakeDb([{ id: "p1", category: "snippet", tags: [], createdAt: 1 }]);

    const links = await strategy.suggestLinks(db, {
      id: "new",
      category: "snippet",
      tags: [],
    });

    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({
      targetId: "p1",
      type: "category-match",
      weight: 1,
    });
  });

  it("weights tag overlap (2 per shared tag) and labels it", async () => {
    const db = fakeDb([
      { id: "p1", category: "note", tags: ["git", "shell"], createdAt: 1 },
    ]);

    const links = await strategy.suggestLinks(db, {
      id: "new",
      category: "command",
      tags: ["git", "shell"],
    });

    expect(links).toHaveLength(1);
    expect(links[0].type).toBe("tag-match");
    expect(links[0].weight).toBe(4);
  });

  it("combines category and tag matches", async () => {
    const db = fakeDb([
      { id: "p1", category: "command", tags: ["git"], createdAt: 1 },
    ]);

    const links = await strategy.suggestLinks(db, {
      id: "new",
      category: "command",
      tags: ["git"],
    });

    expect(links[0].type).toBe("category+tag-match");
    expect(links[0].weight).toBe(3);
  });

  it("never links a node to itself", async () => {
    const db = fakeDb([
      { id: "new", category: "command", tags: ["git"], createdAt: 1 },
    ]);

    const links = await strategy.suggestLinks(db, {
      id: "new",
      category: "command",
      tags: ["git"],
    });

    expect(links).toHaveLength(0);
  });

  it("returns nothing when no candidate matches", async () => {
    const db = fakeDb([
      { id: "p1", category: "note", tags: ["x"], createdAt: 1 },
    ]);

    const links = await strategy.suggestLinks(db, {
      id: "new",
      category: "command",
      tags: ["git"],
    });

    expect(links).toHaveLength(0);
  });

  it("sorts by weight descending and caps at 8 links", async () => {
    const rows: Row[] = [
      { id: "strong", category: "command", tags: ["git", "shell"], createdAt: 100 },
    ];
    for (let i = 0; i < 10; i++) {
      rows.push({ id: `weak${i}`, category: "command", tags: [], createdAt: i });
    }
    const db = fakeDb(rows);

    const links = await strategy.suggestLinks(db, {
      id: "new",
      category: "command",
      tags: ["git", "shell"],
    });

    expect(links).toHaveLength(8);
    expect(links[0].targetId).toBe("strong");
    expect(links[0].weight).toBe(5);
  });
});
