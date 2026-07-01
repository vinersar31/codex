# Codex

**A developer-focused knowledge base and memory engine.** Codex stores your daily
inputs — terminal commands, code snippets, architectural patterns and notes —
and semantically links them into an interactive **3D knowledge graph** with
real-time community clustering.

- 🧠 **Durable graph model** — explicit `nodes` and `edges` collections in Firestore.
- 🌐 **Interactive 3D graph** — drag nodes, click to inspect, watch clusters form.
- ⚡ **Real-time** — new entries are drawn in and the graph re-clusters live.
- 🔗 **Automatic linking** — new nodes are connected to related predecessors by
  category/tag overlap (structured to swap in vector embeddings later).
- 🎨 **Community detection** — Louvain clustering colours nodes by community.

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 |
| Styling | Tailwind CSS v4 |
| Database / Auth | Firebase Firestore + Firebase Auth (client SDK, read-only) |
| Server writes | Firebase Admin SDK (service account) |
| State | Zustand |
| 3D graph | `react-force-graph-3d` + `three` |
| Communities | `graphology` + `graphology-communities-louvain` |

## How it works

```
        ┌── POST /api/ingest ──┐         Admin SDK (server, privileged)
Client ─┤  (Bearer ID token)   ├─► verify token → write node → auto-link edges
        └──────────────────────┘                 │
                                                  ▼
                                            Firestore
                                          nodes / edges
                                                  │  onSnapshot (client, read-only)
                                                  ▼
                              Zustand store ──► Louvain communities ──► react-force-graph-3d
```

- **Single shared knowledge base.** Firebase Auth gates access; every signed-in
  user sees and grows the same graph.
- **Writes are server-only.** The client SDK is read-only (enforced by
  `firestore.rules`); all mutations flow through `/api/ingest` so linking logic
  lives in one place.
- **Communities are computed client-side** on every snapshot, so the layout
  re-clusters in real time with no extra writes.

## Prerequisites

- Node.js 18.18+ (developed on Node 22)
- A Firebase project with **Firestore** and **Authentication** enabled

## Getting started

### 1. Install dependencies

```bash
npm install
```

> An `.npmrc` sets `legacy-peer-deps=true` because `react-force-graph-3d` has
> not yet declared React 19 in its peer range.

> **Try it instantly — demo mode.** With no Firebase configured, `npm run dev`
> opens a fully populated 3D graph with sample data and **no sign-in required**.
> Entries you add stay in memory and reset on reload; configure Firebase below
> to persist and sync data.

### 2. Configure Firebase

In the [Firebase console](https://console.firebase.google.com/):

1. **Create a project** (or use an existing one).
2. **Firestore Database** → *Create database*.
3. **Authentication** → *Sign-in method* → enable **Google**.
4. **Project settings → General → Your apps** → register a Web app and copy the
   config values (for the `NEXT_PUBLIC_FIREBASE_*` vars).
5. **Project settings → Service accounts** → *Generate new private key* (for the
   `FIREBASE_*` admin vars).

### 3. Set environment variables

Copy the example file and fill in the values from step 2:

```bash
cp .env.example .env.local
```

`.env.local` is gitignored. Keep the `FIREBASE_PRIVATE_KEY` value quoted with its
literal `\n` escapes — they are converted to real newlines at runtime.

### 4. Deploy security rules & indexes

The repo ships `firestore.rules` (read-if-authenticated, Admin-only writes) and
`firestore.indexes.json` (composite indexes for the linking queries). With the
[Firebase CLI](https://firebase.google.com/docs/cli):

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

> If you skip this, Firestore will print a one-click link to create each missing
> index the first time the ingest query runs.

### 5. Seed demo data (optional)

Populate the graph with a sample set of commands, snippets, patterns and notes:

```bash
npm run seed
```

### 6. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign in with Google, and
start ingesting. New entries appear in the 3D graph in real time.

## API

### `POST /api/ingest`

Creates a node and auto-generates community edges. Requires a Firebase ID token.

**Headers:** `Authorization: Bearer <firebase-id-token>`

**Body:**

```json
{
  "title": "Undo last commit",
  "content": "git reset --soft HEAD~1",
  "category": "command",
  "tags": ["git", "vcs"],
  "metadata": {}
}
```

`category` must be one of `command | snippet | pattern | note`. Responds `201`
with the created `{ node, edges }`.

## Project structure

```
app/
  page.tsx                 Redirects to /dashboard
  dashboard/page.tsx       Client-only entry (loads the dashboard with ssr:false)
  api/ingest/route.ts      Admin-SDK write path + auto-linking
components/
  Dashboard.tsx            Auth gate + layout
  GraphCanvas.tsx          react-force-graph-3d wrapper (drag, select, colour)
  NodeDetailsPanel.tsx     Selected node details + link history
  HistoryFeed.tsx          Recent entries
  IngestForm.tsx           Manual entry → /api/ingest
  AuthGate.tsx             Firebase Auth sign-in gate
hooks/
  useAuth.ts               Auth session + sign-in/out
  useGraphSubscription.ts  Firestore onSnapshot → store + communities
lib/
  types.ts                 Node/Edge/Graph data model
  firebase.ts              Client SDK (read + auth)
  firebase-admin.ts        Admin SDK (server-only)
  linking.ts               Category/tag link strategy (embeddings-ready)
  community.ts             Louvain community detection
  colors.ts                Community/category palette
store/graphStore.ts        Zustand store
scripts/seed.ts            Demo data seeder
firestore.rules            Security rules
firestore.indexes.json     Composite indexes
```

## Extending: semantic embeddings

Linking is behind a `LinkStrategy` interface in `lib/linking.ts`. The shipped
`CategoryTagLinkStrategy` uses category/tag overlap. To upgrade to true semantic
linking, populate the `embedding` field on nodes and implement an
`EmbeddingLinkStrategy` (cosine similarity / vector search), then swap
`defaultLinkStrategy` — no changes to the ingest route required.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit test suite (Vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run seed` | Seed demo nodes/edges into Firestore |

## Testing

Unit tests use [Vitest](https://vitest.dev/) and cover the pure logic: community
detection (`lib/community.ts`), the colour palette (`lib/colors.ts`) and the
auto-linking heuristic (`lib/linking.ts`, exercised with a fake Firestore).

```bash
npm test            # run once
npm run test:watch  # watch mode
```

Every push and pull request runs lint, tests and a production build via GitHub
Actions (see [.github/workflows/ci.yml](.github/workflows/ci.yml)).

## License

See [LICENSE](LICENSE).
