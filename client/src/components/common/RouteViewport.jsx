import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { isAppendingCollection } from "../../lib/collectionPresentation.js";

export default function RouteViewport({ children }) {
  const root = useRef(null);
  const positions = useRef(new Map());
  const currentKey = useRef(null);
  const previousLocation = useRef(null);
  const location = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => { history.scrollRestoration = previous; };
  }, []);

  useEffect(() => {
    function rememberPosition() {
      if (!currentKey.current) return;
      positions.current.set(currentKey.current, window.scrollY);
      while (positions.current.size > 80) positions.current.delete(positions.current.keys().next().value);
    }
    window.addEventListener("scroll", rememberPosition, { passive: true });
    return () => window.removeEventListener("scroll", rememberPosition);
  }, []);

  useLayoutEffect(() => {
    const previous = previousLocation.current;
    previousLocation.current = location;
    currentKey.current = location.key;
    const changedPage = !previous || previous.pathname !== location.pathname;
    const isExploreSection = pathname => /^\/jelajahi(?:\/(?:ongoing|segera-tayang|jadwal))?\/?$/.test(pathname);
    const changedExploreSection = previous && isExploreSection(previous.pathname) && isExploreSection(location.pathname);
    const saved = navigationType === "POP" ? positions.current.get(location.key) : undefined;
    const appending = isAppendingCollection(previous, location);
    const appendScroll = location.state?.collectionAppendScroll;
    let target = saved ?? (location.state?.scrollToTop ? 0 : appending && Number.isFinite(appendScroll) ? appendScroll : changedPage ? 0 : window.scrollY);
    if (saved === undefined && previous && previous.search !== location.search && !appending && ["/", "/search"].includes(location.pathname)) {
      const results = root.current?.querySelector(".collection-list-toolbar");
      const headerHeight = document.querySelector(".site-header")?.getBoundingClientRect().height || 0;
      if (results) target = Math.min(window.scrollY, Math.max(0, window.scrollY + results.getBoundingClientRect().top - headerHeight - 20));
    }
    let observer;
    let done = false;
    let timeout;
    function stop() { done = true; observer?.disconnect(); clearTimeout(timeout); }
    function restore() {
      if (done) return;
      window.scrollTo({ left: 0, top: target, behavior: "instant" });
      if (Math.abs(window.scrollY - target) < 2) stop();
    }
    restore();
    if (!done && root.current && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(restore);
      observer.observe(root.current);
      timeout = setTimeout(stop, 3000);
    }
    const cancelEvents = ["wheel", "touchstart", "pointerdown", "keydown"];
    for (const event of cancelEvents) window.addEventListener(event, stop, { passive: true, once: true });
    let animation;
    if (previous && changedPage && !changedExploreSection && navigationType !== "POP" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation = root.current?.animate([{ opacity: 0.82 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    }
    return () => {
      stop();
      animation?.cancel();
      for (const event of cancelEvents) window.removeEventListener(event, stop);
    };
  }, [location, navigationType]);

  return <div ref={root} className="site-body">{children}</div>;
}
