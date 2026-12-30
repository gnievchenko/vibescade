import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Search, X } from "lucide-react";
import { HAS_SCORES, IS_DEMO } from "../lib/demoMode";
import { Logo } from "./Logo";

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);

  const params = new URLSearchParams(location.search);
  const urlQ = params.get("q") || "";
  const [searchValue, setSearchValue] = useState(urlQ);

  useEffect(() => {
    setSearchValue(urlQ);
  }, [urlQ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    const next = new URLSearchParams(location.pathname === "/" ? location.search : "");
    if (trimmed) {
      next.set("q", trimmed);
    } else {
      next.delete("q");
    }
    const qs = next.toString();
    navigate(qs ? `/?${qs}` : "/");
  };

  const clearSearch = () => {
    setSearchValue("");
    const next = new URLSearchParams(location.pathname === "/" ? location.search : "");
    next.delete("q");
    const qs = next.toString();
    navigate(qs ? `/?${qs}` : "/");
  };

  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [location]);

  const links = [
    ["/", "Arcade"],
    ...(HAS_SCORES ? [["/rankings", "Game rankings"]] : []),
    ["/creators", "Creators"],
  ];

  // The homepage shows the large logo in its hero instead; search results have no hero.
  const showLogo = location.pathname !== "/" || Boolean(urlQ);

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
          {showLogo && (
            <Link to="/" className="shrink-0" aria-label="Vibescade home">
              <Logo className="block h-6 w-auto md:h-9" />
            </Link>
          )}

          <nav className="mr-auto hidden items-center gap-5 md:flex">
            {links.map(([to, label]) => (
              <Link key={to} to={to} className={navLinkClass(to)}>
                {label}
              </Link>
            ))}
          </nav>

          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="relative min-w-0 flex-1 md:max-w-[280px]"
          >
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-lilac"
            />
            <input
              ref={searchRef}
              type="text"
              aria-label="Search games or creators"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search"
              className="field pl-9 pr-11"
            />
            {searchValue && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center hover:text-sun"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          <Link to="/submit" className="btn btn-dark hidden shrink-0 md:inline-flex">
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
            <Link to="/submit" onClick={() => setMenuOpen(false)} className="btn btn-hot mt-4">
              Submit a game
            </Link>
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
