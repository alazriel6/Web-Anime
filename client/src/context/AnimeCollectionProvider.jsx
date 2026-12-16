import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimeCollectionContext } from "./AnimeCollectionContext.js";
import { adminApi } from "../lib/adminApi.js";
import { ANIME_CATALOG_CHANGED } from "../lib/animeDataEvents.js";
import { invalidateAnimeDetail } from "../lib/animeDetailCache.js";

export default function AnimeCollectionProvider({ children }) {
  const [anime, setAnime] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const pending = useRef(null);
  const fetchedAt = useRef(0);
  const { pathname } = useLocation();

  const load = useCallback((force = false) => {
    if (pending.current && !pending.current.controller.signal.aborted) {
      if (!force) return pending.current.promise;
      pending.current.controller.abort();
    }
    const controller = new AbortController();
    setFetching(true);
    setError("");
    const promise = adminApi("/anime", { signal: controller.signal }).then(data => {
      if (!Array.isArray(data)) throw new Error("Data katalog tidak valid. Coba muat ulang.");
      if (!controller.signal.aborted) { setAnime(data); fetchedAt.current = Date.now(); }
      return data;
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.message);
      return null;
    }).finally(() => {
      if (pending.current?.controller === controller) { pending.current = null; setFetching(false); }
    });
    pending.current = { controller, promise };
    return promise;
  }, []);

  useEffect(() => {
    function changed(event) {
      const { id, method } = event.detail || {};
      invalidateAnimeDetail(id);
      if (method === "DELETE") setAnime(previous => previous?.filter(item => String(item.id) !== String(id)) ?? null);
      load(true);
    }
    window.addEventListener(ANIME_CATALOG_CHANGED, changed);
    return () => {
      window.removeEventListener(ANIME_CATALOG_CHANGED, changed);
      pending.current?.controller.abort();
    };
  }, [load]);

  useEffect(() => {
    if (Date.now() - fetchedAt.current >= 60000) load();
  }, [pathname, load]);

  const reload = useCallback(() => load(), [load]);
  const value = useMemo(() => ({
    anime: anime || [], loading: anime === null && fetching,
    error: anime === null ? error : "", refreshing: anime !== null && fetching, reload,
  }), [anime, fetching, error, reload]);
  return <AnimeCollectionContext.Provider value={value}>{children}</AnimeCollectionContext.Provider>;
}
