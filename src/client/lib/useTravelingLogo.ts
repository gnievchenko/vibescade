import { useLayoutEffect, useRef, useState } from "react";

/** The homepage's large wordmark, which travels. Its parent keeps its place in the page. */
export const HERO_WORDMARK_ID = "hero-wordmark";

/**
 * Carries the homepage's large wordmark into the header as the page scrolls. The page moves
 * it up; this only slides it sideways and shrinks it, so that it lands exactly on the small
 * logo, which then takes over. With reduced motion, the small logo just appears.
 *
 * Put `slotRef` on the small logo. `arriving` is true from when the wordmark reaches the header.
 */
export function useTravelingLogo(hasHero: boolean, menuOpen: boolean) {
  const slotRef = useRef<HTMLAnchorElement>(null);
  const [arriving, setArriving] = useState(false);

  useLayoutEffect(() => {
    const slot = slotRef.current;
    const word = hasHero ? document.getElementById(HERO_WORDMARK_ID) : null;
    const home = word?.parentElement;
    const header = slot?.closest("header");
    if (!slot || !word || !home || !header) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const place = () => {
      const from = home.getBoundingClientRect();
      const to = slot.getBoundingClientRect();
      const headerBottom = header.getBoundingClientRect().bottom;
      const left = from.top + from.height / 2 - (to.top + to.height / 2);
      const travel = reducedMotion.matches
        ? Number(from.bottom < headerBottom)
        : Math.min(1, Math.max(0, window.scrollY / (left + window.scrollY)));
      const landed = travel === 1;
      // Sideways runs ahead of the scroll, to be clear of the header's links and buttons
      const eased = reducedMotion.matches ? 0 : 1 - (1 - travel) ** 2;
      const x = (to.left + to.width / 2 - from.left - from.width / 2) * eased;
      const scale = 1 + (to.width / from.width - 1) * eased;
      const touching =
        landed ||
        (!reducedMotion.matches &&
          from.top + (from.height * (1 - scale)) / 2 < headerBottom + 6);

      word.style.transform = eased ? `translateX(${x}px) scale(${scale})` : "";
      word.style.opacity = landed ? "0" : "";
      // Above the header only while it goes in, and never above the open phone menu
      word.style.zIndex = touching && !menuOpen && !reducedMotion.matches ? "50" : "";
      slot.style.visibility = landed ? "" : "hidden";
      setArriving(touching);
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(home);
    observer.observe(slot);
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      slot.style.visibility = "";
      setArriving(false);
    };
  }, [hasHero, menuOpen]);

  return { slotRef, arriving };
}
