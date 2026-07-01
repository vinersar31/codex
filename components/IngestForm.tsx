"use client";
import { useState, type FormEvent } from "react";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { useGraphStore } from "@/store/graphStore";
import { NODE_CATEGORIES, type NodeCategory } from "@/lib/types";

export function IngestForm() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<NodeCategory>("snippet");
  const [tags, setTags] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ingestLocalNode = useGraphStore((s) => s.ingestLocalNode);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!title.trim() || !content.trim()) {
      setError("Title and content are required.");
      return;
    }

    const parsedTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    // Demo mode: add the node to the in-memory store (no backend/auth).
    if (!isFirebaseConfigured) {
      ingestLocalNode({
        title: title.trim(),
        content: content.trim(),
        category,
        tags: parsedTags,
      });
      setTitle("");
      setContent("");
      setTags("");
      return;
    }

    const user = auth?.currentUser;
    if (!user) {
      setError("You must be signed in to ingest.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/ingest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          category,
          tags: parsedTags,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Failed to ingest.");
      }

      // The real-time listener draws the new node (and its links) into the graph.
      setTitle("");
      setContent("");
      setTags("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to ingest.");
    } finally {
      setSubmitting(false);
    }
  }

  const field =
    "rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Ingest new memory
      </h3>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        className={field}
      />

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Command, snippet, pattern or note…"
        rows={4}
        className={`${field} resize-y font-mono`}
      />

      <div className="flex gap-2">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as NodeCategory)}
          className={field}
        >
          {NODE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <input
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="tags, comma, separated"
          className={`${field} flex-1`}
        />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Ingesting…" : "Ingest"}
      </button>
    </form>
  );
}
