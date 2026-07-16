// Client-side search helpers for filtering already-loaded lists with useMemo
// (no server round-trip). Accent- and case-insensitive, multi-term (AND).

/** Lowercases and strips diacritics so "jose" matches "José". */
export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/**
 * True if every term in `query` (split on whitespace) appears somewhere in
 * `fields` (concatenated, normalized). Empty/blank query always matches.
 */
export function matchesQuery(
  fields: (string | null | undefined)[],
  query: string,
): boolean {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;

  const haystack = normalize(fields.filter(Boolean).join(" "));
  return terms.every((term) => haystack.includes(term));
}
