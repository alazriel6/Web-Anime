import { adminApi } from "./adminApi.js";

const outdated = () => new Error("Backend yang berjalan masih versi lama. Tutup jendela run.bat lalu jalankan lagi. Isian form tetap tersedia; perubahan belum dikirim.");

export async function saveAnimeWithVerifiedBanners(endpoint, method, form) {
  let capabilities;
  try { capabilities = await adminApi("/admin/capabilities"); }
  catch (error) { if (error.status === 404) throw outdated(); throw error; }
  if (capabilities.separate_detail_banner !== true) throw outdated();
  const saved = await adminApi(endpoint, { method, body: JSON.stringify(form) });
  const id = method === "PUT" ? endpoint.split("/").at(-1) : saved.anime_id;
  if (!id) throw new Error("Server tidak mengembalikan ID anime. Periksa katalog sebelum menyimpan ulang.");
  let actual;
  try { actual = await adminApi(`/anime/${id}`); }
  catch { throw new Error("Data sudah dikirim, tetapi hasil simpan belum dapat diperiksa. Buka ulang anime dari katalog sebelum menyimpan lagi."); }
  for (const prefix of ["", "detail_"]) {
    const image = `${prefix}banner_image`;
    if (typeof actual[image] !== "string" || actual[image] !== (form[image] || "").trim()) throw new Error("Perubahan banner belum tersimpan sesuai isian. Isian tetap tersedia. Jalankan ulang backend sebelum mencoba lagi.");
    for (const [name, fallback] of [["banner_position_x", 50], ["banner_position_y", 50], ["banner_zoom", 1]]) {
      const key = `${prefix}${name}`;
      if (actual[key] == null || !Number.isFinite(Number(actual[key])) || Math.abs(Number(actual[key]) - Number(form[key] ?? fallback)) > .011) throw new Error("Posisi banner belum tersimpan sesuai isian. Isian tetap tersedia. Jalankan ulang backend sebelum mencoba lagi.");
    }
  }
  return saved;
}
