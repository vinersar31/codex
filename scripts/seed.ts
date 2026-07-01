/**
 * Seed script — writes the shared demo graph (lib/sampleData) to Firestore.
 *
 * Run with:  npm run seed
 * (loads .env.local via Node's --env-file and executes with tsx).
 *
 * Nodes are written with the same category/tag linking as /api/ingest, so the
 * 3D graph shows several distinct communities out of the box.
 */
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { COLLECTIONS } from "../lib/types";
import { SAMPLE_NODES, scoreLinks } from "../lib/sampleData";

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!projectId || !clientEmail || !privateKey) {
  console.error(
    "✗ Missing Firebase Admin credentials.\n" +
      "  Fill FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY " +
      "in .env.local before running `npm run seed`.",
  );
  process.exit(1);
}

if (!getApps().length) {
  initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
}
const db = getFirestore();

async function seed() {
  const batch = db.batch();
  const now = Date.now();

  // 1. Create nodes with staggered timestamps so ordering is stable.
  const created = SAMPLE_NODES.map((node, index) => {
    const ref = db.collection(COLLECTIONS.nodes).doc();
    const createdAt = Timestamp.fromMillis(
      now - (SAMPLE_NODES.length - index) * 60_000,
    );
    batch.set(ref, {
      title: node.title,
      content: node.content,
      category: node.category,
      tags: node.tags,
      metadata: { seeded: true },
      embedding: null,
      createdAt,
      updatedAt: createdAt,
    });
    return { id: ref.id, category: node.category, tags: node.tags };
  });

  // 2. Link each node to earlier ones sharing its category or tags.
  let edgeCount = 0;
  for (let i = 0; i < created.length; i++) {
    for (const suggestion of scoreLinks(created[i], created.slice(0, i))) {
      const edgeRef = db.collection(COLLECTIONS.edges).doc();
      batch.set(edgeRef, {
        source: created[i].id,
        target: suggestion.targetId,
        type: suggestion.type,
        weight: suggestion.weight,
        createdAt: Timestamp.now(),
      });
      edgeCount++;
    }
  }

  await batch.commit();
  console.log(`✓ Seeded ${created.length} nodes and ${edgeCount} edges.`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("✗ Seed failed:", err);
    process.exit(1);
  });
