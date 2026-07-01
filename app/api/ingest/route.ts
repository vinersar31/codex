import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import { defaultLinkStrategy } from "@/lib/linking";
import {
  COLLECTIONS,
  NODE_CATEGORIES,
  type GraphEdge,
  type GraphNode,
  type IngestRequest,
} from "@/lib/types";

// firebase-admin needs the Node.js runtime (not the Edge runtime).
export const runtime = "nodejs";

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/** Verify the Firebase ID token and return the caller's uid, or null. */
async function resolveUid(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer (.+)$/i);
  if (!match) return null;
  try {
    const decoded = await getAdminAuth().verifyIdToken(match[1]);
    return decoded.uid;
  } catch {
    return null;
  }
}

/** Normalise, de-duplicate and cap the tag list. */
function sanitizeTags(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const cleaned = input
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set(cleaned)).slice(0, 20);
}

/**
 * POST /api/ingest
 * Saves a new knowledge node and auto-generates community edges to related
 * predecessors. This is the single write path for the graph (the client SDK is
 * read-only), so all linking logic lives here.
 */
export async function POST(request: Request) {
  const uid = await resolveUid(request);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: IngestRequest;
  try {
    body = (await request.json()) as IngestRequest;
  } catch {
    return badRequest("Request body must be valid JSON.");
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const category = body.category;

  if (!title) return badRequest("`title` is required.");
  if (!content) return badRequest("`content` is required.");
  if (!NODE_CATEGORIES.includes(category)) {
    return badRequest(
      `\`category\` must be one of: ${NODE_CATEGORIES.join(", ")}.`,
    );
  }

  const tags = sanitizeTags(body.tags);
  const metadata =
    body.metadata &&
    typeof body.metadata === "object" &&
    !Array.isArray(body.metadata)
      ? (body.metadata as Record<string, unknown>)
      : {};
  const storedMetadata = { ...metadata, createdBy: uid };

  const db = getAdminDb();

  try {
    // 1. Persist the new node.
    const nodeRef = db.collection(COLLECTIONS.nodes).doc();
    const serverNow = FieldValue.serverTimestamp();
    await nodeRef.set({
      title,
      content,
      category,
      tags,
      metadata: storedMetadata,
      embedding: null,
      createdAt: serverNow,
      updatedAt: serverNow,
    });

    // 2. Auto-generate community links to related predecessors.
    const suggestions = await defaultLinkStrategy.suggestLinks(db, {
      id: nodeRef.id,
      category,
      tags,
    });

    const batch = db.batch();
    const nowMs = Date.now();
    const edges: GraphEdge[] = [];
    for (const suggestion of suggestions) {
      const edgeRef = db.collection(COLLECTIONS.edges).doc();
      batch.set(edgeRef, {
        source: nodeRef.id,
        target: suggestion.targetId,
        type: suggestion.type,
        weight: suggestion.weight,
        createdAt: FieldValue.serverTimestamp(),
      });
      edges.push({
        id: edgeRef.id,
        source: nodeRef.id,
        target: suggestion.targetId,
        type: suggestion.type,
        weight: suggestion.weight,
        createdAt: nowMs,
      });
    }
    if (edges.length > 0) await batch.commit();

    // 3. Respond with client-friendly (epoch-ms) shapes.
    const node: GraphNode = {
      id: nodeRef.id,
      title,
      content,
      category,
      tags,
      metadata: storedMetadata,
      embedding: null,
      createdAt: nowMs,
      updatedAt: nowMs,
    };

    return NextResponse.json({ node, edges }, { status: 201 });
  } catch (err) {
    console.error("[/api/ingest] failed:", err);
    return NextResponse.json({ error: "Failed to ingest node." }, { status: 500 });
  }
}
