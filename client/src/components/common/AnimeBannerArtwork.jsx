import { useState } from "react";
import { defaultBanner } from "../../lib/defaultBanners.js";
import { displayImageUrl } from "../../lib/imageUrl.js";
import "../../styles/animeBannerArtwork.css";

function imageSource(value) {
  return typeof value === "string" && /^(https?:\/\/|\/(?!\/))/i.test(value.trim()) ? value.trim() : "";
}

export default function AnimeBannerArtwork({ anime, className, onImageLoad, onImageError, variant = "home" }) {
  const [failedImages, setFailedImages] = useState([]);
  const [loaded, setLoaded] = useState(null);
  const detail = variant === "detail";
  const prefix = detail ? "detail_" : "";
  const poster = imageSource(anime.image);
  const artwork = [imageSource(anime[`${prefix}banner_image`]), defaultBanner(anime), poster]
    .find(src => src && !failedImages.includes(src));
  const dimensions = loaded?.src === artwork ? loaded : null;
  const coordinate = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;
  const x = coordinate(anime[`${prefix}banner_position_x`] ?? 50, 50, 0, 100);
  const y = coordinate(anime[`${prefix}banner_position_y`] ?? 50, 50, 0, 100);
  const zoom = coordinate(anime[`${prefix}banner_zoom`] ?? 1, 1, 1, 2);
  const posterBackdrop = detail && artwork === poster && artwork !== imageSource(anime.detail_banner_image) && artwork !== defaultBanner(anime);
  return <div className={`anime-banner-artwork ${className}`} data-poster-backdrop={posterBackdrop || undefined} aria-hidden="true">
    {dimensions && !posterBackdrop && <span className="anime-banner-ambient" style={{ backgroundImage: `url(${JSON.stringify(displayImageUrl(artwork))})`, backgroundPosition: `${x}% ${y}%` }} />}
    {artwork && <img key={artwork} src={displayImageUrl(artwork)} alt="" fetchPriority="high"
    data-wide={dimensions && dimensions.width / dimensions.height > 3 ? "true" : undefined}
    style={{ maxWidth: detail && !posterBackdrop ? dimensions?.width : undefined, maxHeight: detail && !posterBackdrop ? dimensions?.height : undefined, visibility: dimensions ? "visible" : "hidden", left: `${x}%`, top: `${y}%`, objectPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, transform: `translate(-${x}%, -${y}%) scale(${zoom})` }}
    onLoad={event => { const size = { src: artwork, width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight }; setLoaded(size); onImageLoad?.(size); }}
    onError={() => { setFailedImages(previous => [...previous, artwork]); onImageError?.(artwork); }} />}</div>;
}
