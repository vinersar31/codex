/**
 * Categorical palette used to colour detected communities in the 3D graph.
 * Community ids cycle through the palette by index, so a given community keeps
 * a stable colour across real-time updates.
 */
const PALETTE = [
  "#60a5fa", // blue
  "#f472b6", // pink
  "#34d399", // green
  "#fbbf24", // amber
  "#a78bfa", // violet
  "#f87171", // red
  "#22d3ee", // cyan
  "#a3e635", // lime
  "#fb923c", // orange
  "#e879f9", // fuchsia
] as const;

export function communityColor(community: number): string {
  const index = ((community % PALETTE.length) + PALETTE.length) % PALETTE.length;
  return PALETTE[index];
}

export const CATEGORY_ACCENT: Record<string, string> = {
  command: "#22d3ee",
  snippet: "#a3e635",
  pattern: "#a78bfa",
  note: "#fbbf24",
};
