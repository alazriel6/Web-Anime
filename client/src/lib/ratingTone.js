export function ratingTone(value) {
  const score = Number(value);
  if (!Number.isFinite(score) || score <= 0 || score > 10) return "unrated";
  return score >= 9 ? "high" : score >= 7 ? "medium" : "low";
}
