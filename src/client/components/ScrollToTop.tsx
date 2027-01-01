import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType, type Location } from "react-router-dom";

/** How far down each visited address was left, by its history key. */
const places = new Map<string, number>();
/** The homepage address visited last, filters and all. */
let arcade: { to: string; key: string } | null = null;

const savedPlace = ({ key, state }: Location): number | undefined =>
  places.get(key) ?? places.get(state?.placeOf);

/** Whether this address was open before and goes back to where it was left. */
export const hasSavedPlace = (location: Location) => savedPlace(location) !== undefined;

/** Link props that go back to the homepage with its filters and scroll position kept. */
export const placeInArcade = () =>
  arcade ? { to: arcade.to, state: { placeOf: arcade.key } } : { to: "/" };

/** How long a page that is still loading gets to grow back to its old height. */
const RESTORE_FOR_MS = 4000;
const MOVES = ["wheel", "touchstart", "pointerdown", "keydown"];

/** Scrolls to a saved place, again as the page grows, until it is reached or the visitor moves. */
function restore(top: number): () => void {
  const stop = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    MOVES.forEach((type) => window.removeEventListener(type, stop));
  };
  const go = () => {
    window.scrollTo({ top, behavior: "instant" });
    if (Math.abs(window.scrollY - top) < 2) stop();
  };
  const observer = new ResizeObserver(go);
  const timer = window.setTimeout(stop, RESTORE_FOR_MS);
  MOVES.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  observer.observe(document.body);
  go();
  return stop;
}

/**
 * Starts a newly opened page or search at the top. Going back keeps its place, and so do
 * filters on the same page.
 */
export const ScrollToTop = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { pathname, search, key } = location;
  const page = `${pathname}?${new URLSearchParams(search).get("q") ?? ""}`;
  const lastPage = useRef(page);
  const currentKey = useRef(key);

  useEffect(() => {
    const onScroll = () => places.set(currentKey.current, window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    const top = savedPlace(location);
    if (pathname === "/") arcade = { to: pathname + search, key };
    if (currentKey.current === key) return;
    currentKey.current = key;
    const samePage = lastPage.current === page;
    lastPage.current = page;
    if (samePage) {
      // A filter keeps the place, and the visitor may leave without scrolling again
      places.set(key, window.scrollY);
      return;
    }
    if (top !== undefined) return restore(top);
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [key]);

  return null;
};
