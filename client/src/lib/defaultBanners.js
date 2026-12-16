// Local landscape artwork; a custom banner saved by the admin always takes priority.
const banners = new Map([
  ["sousou no frieren", "/banners/frieren.jpg"],
  ["shingeki no kyojin attack on titan s3 part 1 2", "/banners/titan.jpg"],
  ["fruits basket season 3", "/banners/fruits.jpg"],
  ["kusuriya no hitorigoto season 2", "/banners/kusuriya.jpg"],
  ["naruto shippuden", "/banners/naruto.jpg"],
  ["naruto shippuuden", "/banners/naruto.jpg"],
]);

export function defaultBanner(anime) {
  const title = (anime.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return banners.get(title) || "";
}
