export function parseSpacing(value: unknown, fallback = 0.55) {
  const next = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(next)) return fallback;
  return Math.min(4, Math.max(-2, next));
}
