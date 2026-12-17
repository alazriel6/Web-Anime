import { Star } from "lucide-react";
import { ratingTone } from "../lib/ratingTone.js";
import "../styles/ratingBadge.css";

export default function AnimeRatingBadge({ score, label = "Jacob" }) {
  const tone = ratingTone(score);
  const owner = label === "/ 10" ? "Jacob" : label.replace(/^Rating /, "");
  return <span className="anime-rating-badge" data-rating-tone={tone} aria-label={`Rating ${owner}: ${tone === "unrated" ? "belum dinilai" : `${Number(score).toFixed(1)} dari 10`}`}>
    <Star size={13} aria-hidden="true" /><strong>{tone === "unrated" ? "—" : Number(score).toFixed(1)}</strong><small>{label}</small>
  </span>;
}
