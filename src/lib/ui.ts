/**
 * The "depth" signature: a stage's probability maps to the depth of the brand
 * indigo — shallow (low probability) is pale lavender, deep (high probability)
 * approaches the pressed indigo. Solid HSL usable on both themes (bars,
 * borders, pills).
 */
export function stageAccent(probability: number | null | undefined): string {
  const p = Math.max(0, Math.min(100, probability ?? 0));
  const lightness = 62 - (p / 100) * 26; // 62% shallow → 36% deep
  return `hsl(246 70% ${lightness.toFixed(0)}%)`;
}

/** Soft, theme-agnostic wash of the stage accent (for subtle backgrounds). */
export function stageSoftBg(probability: number | null | undefined): string {
  return `color-mix(in srgb, ${stageAccent(probability)} 14%, transparent)`;
}

/** Up-to-two-letter initials from a name ("Ana Paula" → "AP"). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Deterministic avatar colors derived from a seed (name), stable across renders. */
export function avatarColor(seed: string): { bg: string; fg: string } {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const hue = hash % 360;
  return { bg: `hsl(${hue} 42% 42%)`, fg: "#ffffff" };
}
