import { synopsisParagraphs } from "../../lib/synopsis.js";

export default function AnimeSynopsis({ text, emptyText = "Sinopsis belum tersedia." }) {
  const paragraphs = synopsisParagraphs(text);
  return paragraphs.length ? <div className="anime-synopsis">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <p className="anime-detail-empty">{emptyText}</p>;
}
