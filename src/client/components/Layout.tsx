import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { HAS_SCORES, IS_DEMO } from "../lib/demoMode";
import { Logo } from "./Logo";
import { SearchForm } from "./SearchForm";

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [location]);

  // The homepage starts with a large logo, so the small one waits until that has scrolled
  // under the header. Search results have no large logo.
  const hasHero = location.pathname === "/" && !new URLSearchParams(location.search).get("q");
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    setPastHero(false);
    const heroLogo = hasHero && document.getElementById("hero-logo");
    if (!heroLogo) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPastHero(!entry.isIntersecting),
      { rootMargin: "-60px 0px 0px" },
    );
    observer.observe(heroLogo);
    return () => observer.disconnect();
  }, [hasHero]);

  const links = [
    ["/", "Arcade"],
    ...(HAS_SCORES ? [["/rankings", "Game rankings"]] : []),
    ["/creators", "Creators"],
  ];

  const navLinkClass = (path: string) => {
    const active =
      path === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(path);
    return `border-b-[3px] py-2 font-semibold hover:text-sun ${
      active ? "border-sun text-sun" : "border-transparent"
    }`;
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 bg-dusk">
        <div className="mx-auto flex max-w-[1280px] items-center gap-3 px-5 py-2 md:gap-6 md:py-3">
          <Link
            to="/"
            onClick={() => window.scrollTo(0, 0)}
            className={`mr-auto min-w-0 transition-[opacity,visibility] duration-200 motion-reduce:transition-none md:shrink-0 ${
              hasHero && !pastHero ? "invisible opacity-0" : ""
            }`}
            aria-label="Vibescade home"
          >
            <Logo className="block h-auto w-[137px] max-w-full md:h-9 md:w-auto" />
          </Link>

          <nav className="mr-auto hidden items-center gap-5 md:flex">
            {links.map(([to, label]) => (
              <Link key={to} to={to} className={navLinkClass(to)}>
                {label}
              </Link>
            ))}
          </nav>

          <Link
            to="/submit"
            className="btn btn-hot shrink-0 whitespace-nowrap px-3 text-[15px] md:px-5 md:text-base"
          >
            Submit a game
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="btn btn-dark w-11 shrink-0 px-0 md:hidden"
          >
            {menuOpen ? (
              <X aria-hidden="true" className="h-6 w-6" />
            ) : (
              <Menu aria-hidden="true" className="h-6 w-6" />
            )}
          </button>
        </div>

        {menuOpen && (
          <nav
            id="phone-menu"
            className="absolute inset-x-0 top-full flex flex-col bg-ink px-5 pb-5 pt-2 text-lg shadow-[0_8px_0_#15052788] md:hidden"
          >
            {links.map(([to, label]) => (
              <Link key={to} to={to} onClick={() => setMenuOpen(false)} className={navLinkClass(to)}>
                {label}
              </Link>
            ))}
            <SearchForm className="mt-4" />
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-ink">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-7 gap-y-2 px-5 py-7">
          <span className="mr-auto">
            Vibescade, a curated arcade of AI-made web games.
            {IS_DEMO && " Games open on their creators’ own sites."}
          </span>
          {[
            ...(HAS_SCORES ? [["/rankings", "Game rankings"]] : []),
            ["/creators", "Creators"],
            ["/submit", "Submit"],
            ...(IS_DEMO ? [] : [["/admin", "Admin"]]),
          ].map(([to, label]) => (
            <Link
              key={to}
              to={to}
              className="py-2 underline underline-offset-4 hover:text-sun"
            >
              {label}
            </Link>
          ))}
        </div>
      </footer>
    </div>
  );
};
