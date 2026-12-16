import { useContext } from "react";
import { AnimeCollectionContext } from "../context/AnimeCollectionContext.js";

export default function useAnimeCollection() {
  const context = useContext(AnimeCollectionContext);
  if (!context) throw new Error("useAnimeCollection harus digunakan di dalam AnimeCollectionProvider.");
  return context;
}
