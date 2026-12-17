import { useEffect, useState } from "react";

const cache = new Map();
const refreshInterval = 10 * 60 * 1000;
function remembered(endpoint) {
  const entry = cache.get(endpoint);
  return entry && Date.now() - entry.at < refreshInterval ? entry.data : null;
}

export default function useExploreData(endpoint) {
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState(() => ({ endpoint, data: remembered(endpoint), loading: true, error: "" }));
  useEffect(() => {
    if (!endpoint) { setState({ endpoint, data: null, loading: false, error: "" }); return; }
    let alive = true, controller, lastAttempt = 0;
    async function load(force = false) {
      const saved = !force && remembered(endpoint);
      if (saved) { lastAttempt = Date.now(); setState({ endpoint, data: saved, loading: false, error: "" }); return; }
      if (document.hidden) return;
      controller?.abort(); controller = new AbortController(); lastAttempt = Date.now();
      setState(previous => ({ endpoint, data: previous.endpoint === endpoint ? previous.data : null, loading: true, error: "" }));
      try {
        const response = await fetch(`/api${endpoint}`, { signal: controller.signal, headers: { Accept: "application/json" } });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw Object.assign(new Error(data?.error || "Anime belum bisa dimuat."), { status: response.status });
        if (!data || !Array.isArray(data.items) && !data.anime) throw new Error("Anime belum bisa dimuat.");
        cache.delete(endpoint); cache.set(endpoint, { data, at: Date.now() });
        while (cache.size > 40) cache.delete(cache.keys().next().value);
        if (alive) setState({ endpoint, data, loading: false, error: "" });
      } catch (error) {
        if (alive && error.name !== "AbortError") setState(previous => ({ ...previous, loading: false, error: error.status ? error.message : "Anime belum bisa dimuat. Coba lagi sebentar." }));
      }
    }
    load(retry > 0);
    const timer = window.setInterval(() => load(true), refreshInterval);
    const resume = () => { if (!document.hidden && Date.now() - lastAttempt >= refreshInterval) load(true); };
    document.addEventListener("visibilitychange", resume);
    return () => { alive = false; controller?.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", resume); };
  }, [endpoint, retry]);
  const current = state.endpoint === endpoint ? state : { data: remembered(endpoint), loading: true, error: "" };
  return { ...current, reload: () => setRetry(value => value + 1) };
}
