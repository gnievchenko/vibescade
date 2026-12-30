import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { IS_DEMO } from "../lib/demoMode";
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

  // The unfiltered homepage shows the large logo in its hero instead.
  const showLogo =
    location.pathname !== "/" || Boolean(urlQ || params.get("category"));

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
      <header className="z-40 bg-dusk sm:sticky sm:top-0">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 sm:gap-x-6">
          {showLogo && (
            <Link to="/" className="shrink-0" aria-label="Vibescade home">
              <Logo className="block h-9 w-auto" />
            </Link>
          )}

          <nav className="mr-auto flex items-center gap-5">
            <Link to="/" className={navLinkClass("/")}>
              Arcade
            </Link>
            {!IS_DEMO && (
              <Link to="/rankings" className={navLinkClass("/rankings")}>
                Rankings
              </Link>
            )}
            <Link to="/creators" className={navLinkClass("/creators")}>
              Creators
            </Link>
          </nav>

          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="relative min-w-0 flex-[1_1_130px] sm:max-w-[280px]"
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
              placeholder="Search games"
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

          <Link to="/submit" className="btn btn-sun">
            Submit a game
          </Link>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-ink">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-7 gap-y-2 px-5 py-7">
          <span className="mr-auto">
            Vibescade, a curated arcade of AI-made web games.
            {IS_DEMO && " Games open on their creators’ own sites. Your upvotes are only saved in this browser."}
          </span>
          {[
            ...(IS_DEMO ? [] : [["/rankings", "Rankings"]]),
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
