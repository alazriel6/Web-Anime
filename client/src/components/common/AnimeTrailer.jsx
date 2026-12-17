import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { trailerEmbed } from "../../lib/trailer.js";
import AnimePoster from "../AnimePoster.jsx";
import "../../styles/animeTrailer.css";

export default function AnimeTrailer({ url, title, image }) {
  const [playing, setPlaying] = useState(false);
  const frame = useRef(null);
  const video = trailerEmbed(url);
  useEffect(() => { if (playing) frame.current?.focus(); }, [playing]);
  if (!video) return null;
  return <section id="anime-trailer" className="anime-detail-section anime-trailer" aria-labelledby="anime-trailer-title">
    <div className="anime-detail-section-heading"><h2 id="anime-trailer-title">Trailer</h2><a href={video.url} target="_blank" rel="noopener noreferrer">Buka di {video.provider}<ArrowUpRight size={13} /></a></div>
    <div className="anime-trailer-player">
      {playing ? <iframe ref={frame} src={`${video.src}&autoplay=1`} title={`Trailer ${title}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <button type="button" className="anime-trailer-start" onClick={() => setPlaying(true)} aria-label={`Putar trailer ${title}`}><AnimePoster src={image} /><span><Play size={23} aria-hidden="true" />Putar trailer</span></button>}
    </div>
  </section>;
}
