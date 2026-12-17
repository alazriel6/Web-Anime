import { useSyncExternalStore } from "react";

const query = "(max-width: 1023px)";
function subscribe(listener) {
  const media = window.matchMedia(query);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
const snapshot = () => window.matchMedia(query).matches;
const serverSnapshot = () => false;

export default function useCompactLayout() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
