import { Quote } from "lucide-react";
import "../styles/animeNote.css";

export default function AnimeNote({ note, full = false }) {
  if (!note?.trim()) return null;
  return <blockquote className={`anime-note${full ? " anime-note--full" : ""}`} aria-label="Catatan Jacob"><Quote size={13} aria-hidden="true" /><p>{note.trim()}</p></blockquote>;
}
