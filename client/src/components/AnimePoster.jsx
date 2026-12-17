import { useState } from "react";
import { ImageOff } from "lucide-react";
import { displayImageUrl } from "../lib/imageUrl.js";

export default function AnimePoster({ src, title = "", className = "", onLoad }) {
  const [failedSrc, setFailedSrc] = useState(null);
  return (
    <div className={`jacob-poster ${className}`}>
      {src && failedSrc !== src
        ? <img src={displayImageUrl(src)} alt={title} loading="lazy" decoding="async" width="240" height="360" onLoad={onLoad} onError={() => setFailedSrc(src)} />
        : <ImageOff size={20} aria-label="Poster tidak tersedia" />}
    </div>
  );
}
