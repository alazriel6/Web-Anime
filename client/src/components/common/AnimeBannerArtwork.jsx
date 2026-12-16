import { useState } from "react";
import { defaultBanner } from "../../lib/defaultBanners.js";
import "../../styles/animeBannerArtwork.css";

function imageSource(value) {
  return typeof value === "string" && /^(https?:\/\/|\/(?!\/))/i.test(value.trim()) ? value.trim() : "";
}

export default function AnimeBannerArtwork({ anime, className, onImageLoad }) {
  const [failedImages, setFailedImages] = useState([]);
  const [loaded, setLoaded] = useState(null);
  const artwork = [imageSource(anime.banner_image), defaultBanner(anime), imageSource(anime.image)]
    .find(src => src && !failedImages.includes(src));
  const dimensions = loaded?.src === artwork ? loaded : null;
  const coordinate = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;
  const x = coordinate(anime.banner_position_x ?? 50, 50, 0, 100);
  const y = coordinate(anime.banner_position_y ?? 50, 50, 0, 100);
  const zoom = coordinate(anime.banner_zoom ?? 1, 1, 1, 2);
  return <div className={`anime-banner-artwork ${className}`} aria-hidden="true">{artwork && <img key={artwork} src={artwork} alt="" fetchPriority="high"
    data-wide={dimensions && dimensions.width / dimensions.height > 3 ? "true" : undefined}
    style={{ maxWidth: dimensions?.width, maxHeight: dimensions?.height, visibility: dimensions ? "visible" : "hidden", left: `${x}%`, top: `${y}%`, objectPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, transform: `translate(-${x}%, -${y}%) scale(${zoom})` }}
    onLoad={event => { const size = { src: artwork, width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight }; setLoaded(size); onImageLoad?.(size); }}
    onError={() => setFailedImages(previous => [...previous, artwork])} />}</div>;
}
