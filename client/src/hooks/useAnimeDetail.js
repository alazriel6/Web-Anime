import { useCallback, useEffect, useRef, useState } from "react";
import { adminApi } from "../lib/adminApi.js";
import { ANIME_CATALOG_CHANGED } from "../lib/animeDataEvents.js";
import { readAnimeDetail, rememberAnimeDetail } from "../lib/animeDetailCache.js";
import useAnimeCollection from "./useAnimeCollection.js";

export default function useAnimeDetail(id) {
  const { anime: collection } = useAnimeCollection();
  const requestController = useRef(null);
  const [state, setState] = useState(() => {
    const cached = readAnimeDetail(id);
    return { detail: cached, loading: !cached, error: "", notFound: false };
  });
  const load = useCallback(async (signal, force = false) => {
    const cached = !force && readAnimeDetail(id);
    if (cached) { setState({ detail: cached, loading: false, error: "", notFound: false }); return; }
    setState(previous => ({ ...previous, loading: true, error: "", notFound: false }));
    try {
      const data = await adminApi(`/anime/${id}`, { signal });
      if (!data || String(data.id) !== String(id) || typeof data.title !== "string") throw new Error("Data detail anime tidak valid.");
      if (!signal?.aborted) {
        rememberAnimeDetail(data);
        setState({ detail: data, loading: false, error: "", notFound: false });
      }
    } catch (error) {
      if (!signal?.aborted) setState(previous => ({ ...previous, loading: false, error: error.message, notFound: error.status === 404 || error.status === 400 }));
    }
  }, [id]);
  const refresh = useCallback((force = false) => {
    requestController.current?.abort();
    requestController.current = new AbortController();
    return load(requestController.current.signal, force);
  }, [load]);
  useEffect(() => {
    refresh();
    function changed(event) {
      if (event.detail?.id != null && String(event.detail.id) !== String(id)) return;
      refresh(true);
    }
    window.addEventListener(ANIME_CATALOG_CHANGED, changed);
    return () => { requestController.current?.abort(); window.removeEventListener(ANIME_CATALOG_CHANGED, changed); };
  }, [refresh, id]);
  return { ...state, anime: state.detail || collection.find(item => String(item.id) === String(id)) || null, reload: () => refresh(true) };
}
