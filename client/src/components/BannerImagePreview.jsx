import { useId, useRef, useState } from "react";
import { Move, RotateCcw } from "lucide-react";
import AnimeBannerArtwork from "./common/AnimeBannerArtwork.jsx";
import "../styles/animeSpotlight.css";
import "../styles/animeDetail.css";

const limit = value => Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;

export default function BannerImagePreview({ anime, disabled, onChange, variant = "home" }) {
  const scoped = variant === "detail" ? { ...anime, banner_position_x: anime.detail_banner_position_x, banner_position_y: anime.detail_banner_position_y, banner_zoom: anime.detail_banner_zoom } : anime;
  const update = values => onChange(variant === "detail" ? Object.fromEntries(Object.entries(values).map(([name, value]) => [`detail_${name}`, value])) : values);
  return <BannerPositionEditor anime={scoped} sourceAnime={anime} mode={variant} disabled={disabled} onChange={update} />;
}

function BannerPositionEditor({ anime, sourceAnime, mode, disabled, onChange }) {
  const [size, setSize] = useState(null);
  const [failedCustom, setFailedCustom] = useState(false);
  const requested = (sourceAnime[mode === "detail" ? "detail_banner_image" : "banner_image"] || "").trim();
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);
  const helpId = useId();
  const small = size && (size.width < 1600 || size.height < 300);
  const portrait = size && size.width / size.height < 1.5;
  const x = Number(anime.banner_position_x ?? 50);
  const y = Number(anime.banner_position_y ?? 50);
  const zoom = Number(anime.banner_zoom ?? 1);

  function start(event) {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    const image = event.currentTarget.querySelector("img");
    if (!image?.naturalWidth) return;
    const frame = event.currentTarget.getBoundingClientRect();
    const rect = image.getBoundingClientRect();
    const ratios = [rect.width / image.naturalWidth, rect.height / image.naturalHeight];
    const scale = getComputedStyle(image).objectFit === "contain" ? Math.min(...ratios) : Math.max(...ratios);
    drag.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, x, y, spaceX: frame.width - image.naturalWidth * scale, spaceY: frame.height - image.naturalHeight * scale };
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function move(event) {
    const saved = drag.current;
    if (disabled || !saved || saved.pointer !== event.pointerId) return;
    onChange({
      banner_position_x: Math.abs(saved.spaceX) < 1 ? saved.x : limit(saved.x + (event.clientX - saved.startX) / saved.spaceX * 100),
      banner_position_y: Math.abs(saved.spaceY) < 1 ? saved.y : limit(saved.y + (event.clientY - saved.startY) / saved.spaceY * 100),
    });
  }
  function stop(event) {
    if (!drag.current || drag.current.pointer !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function keyboard(event) {
    if (disabled) return;
    if (event.key === "Escape" && drag.current) {
      onChange({ banner_position_x: drag.current.x, banner_position_y: drag.current.y });
      stop({ currentTarget: event.currentTarget, pointerId: drag.current.pointer });
      event.preventDefault();
      return;
    }
    const step = event.shiftKey ? 10 : 2;
    const directions = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    onChange({ banner_position_x: limit(x + direction[0]), banner_position_y: limit(y + direction[1]) });
  }

  return <div className="jacob-banner-image-preview">
    <div className="jacob-banner-preview-toolbar"><span>Atur posisi banner {mode === "home" ? "beranda" : "detail"}</span></div>
    <div className={`jacob-banner-positioner jacob-banner-positioner--${mode}${dragging ? " is-dragging" : ""}`} role="group" aria-label={`Geser posisi gambar banner${mode === "detail" ? " detail" : ""}`} aria-describedby={helpId} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : 0} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={() => { drag.current = null; setDragging(false); }} onKeyDown={keyboard}>
      <AnimeBannerArtwork anime={sourceAnime} variant={mode} className={mode === "home" ? "anime-spotlight-art" : "anime-detail-banner"} onImageLoad={setSize} onImageError={src => { if (requested && src === requested) setFailedCustom(true); }} />
      {mode === "home" && <div className="jacob-banner-preview-copy" aria-hidden="true"><span>DETAIL ANIME</span><strong>{anime.title || "Judul anime"}</strong></div>}
      <span className="jacob-banner-drag-hint" aria-hidden="true"><Move size={14} />Seret gambar</span>
    </div>
    {failedCustom && <p className="jacob-notice jacob-notice--error" role="alert">Gambar banner dari alamat ini gagal dimuat. Pratinjau memakai gambar cadangan. Gunakan URL gambar langsung atau path file yang tersedia di website.</p>}
    <p className="jacob-banner-position-help" id={helpId}>Seret dengan mouse atau sentuhan. Tombol panah juga bisa digunakan saat pratinjau dipilih. Posisi disimpan saat kamu menyimpan anime.</p>
    <div className="jacob-banner-position-controls">
      <label>Horizontal <output>{Math.round(x)}%</output><input aria-label={`Posisi horizontal banner${mode === "detail" ? " detail" : ""}`} type="range" min="0" max="100" step="0.1" value={x} onChange={event => onChange({ banner_position_x: Number(event.target.value) })} /></label>
      <label>Vertikal <output>{Math.round(y)}%</output><input aria-label={`Posisi vertikal banner${mode === "detail" ? " detail" : ""}`} type="range" min="0" max="100" step="0.1" value={y} onChange={event => onChange({ banner_position_y: Number(event.target.value) })} /></label>
      <label>Pembesaran <output>{Math.round(zoom * 100)}%</output><input aria-label={`Pembesaran banner${mode === "detail" ? " detail" : ""}`} type="range" min="100" max="200" step="5" value={Math.round(zoom * 100)} onChange={event => onChange({ banner_zoom: Number(event.target.value) / 100 })} /></label>
      <button className="jacob-button" type="button" onClick={() => onChange({ banner_position_x: 50, banner_position_y: 50, banner_zoom: 1 })}><RotateCcw size={14} />Reset posisi{mode === "detail" ? " detail" : ""}</button>
    </div>
    {size && <p className="jacob-banner-resolution" role="status"><strong>{size.width} × {size.height} piksel</strong><span>{small ? "Gambar ini terlalu kecil untuk banner besar. Gunakan sumber horizontal 1920 piksel atau lebih lebar." : portrait ? "Gambar ini vertikal. Pilih gambar horizontal agar wajah dan karakter tidak banyak terpotong." : "Gambar horizontal beresolusi besar."}</span></p>}
  </div>;
}
