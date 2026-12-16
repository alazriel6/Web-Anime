import { ANIME_CATALOG_CHANGED } from "./animeDataEvents.js";

export async function adminApi(endpoint, options = {}) {
  let response;
  try {
    response = await fetch(`/api${endpoint}`, {
      ...options,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new Error("Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error || "Permintaan gagal. Silakan coba lagi.");
    error.status = response.status;
    throw error;
  }
  if (data === null) throw new Error("Respons server tidak valid. Silakan coba lagi.");
  const method = (options.method || "GET").toUpperCase();
  const mutation = endpoint.match(/^\/anime(?:\/(\d+))?$/);
  if (mutation && ["POST", "PUT", "DELETE"].includes(method) && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ANIME_CATALOG_CHANGED, { detail: { method, id: mutation[1] || data.anime_id } }));
  }
  return data;
}
