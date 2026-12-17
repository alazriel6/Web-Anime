export function trailerEmbed(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  let id;
  if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
    id = url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)\/?$/)?.[1];
  } else if (host === "youtu.be") id = url.pathname.slice(1).replace(/\/$/, "");
  if (id && /^[\w-]{11}$/.test(id)) return { src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, url: `https://www.youtube.com/watch?v=${id}`, provider: "YouTube" };
  if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
    const video = url.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1];
    if (video) return { src: `https://player.vimeo.com/video/${video}?dnt=1`, url: `https://vimeo.com/${video}`, provider: "Vimeo" };
  }
  return null;
}
