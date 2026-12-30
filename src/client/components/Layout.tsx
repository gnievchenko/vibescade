import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Flame, Gamepad2, Plus, Search, Shield, Trophy, Users, X } from "lucide-react";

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

  const navLinkClass = (path: string) => {
    const active =
      path === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(path);
    return `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      active
        ? "bg-white/10 text-white"
        : "text-slate-300 hover:bg-white/5 hover:text-white"
    }`;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090B11]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-fuchsia-600 shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition">
              <Gamepad2 className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                VIBE<span className="text-cyan-400">SCADE</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                AI Web Arcade
              </span>
            </div>
          </Link>

          {/* Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 max-w-md mx-2 hidden sm:block"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search games or creators..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-14 text-sm text-white placeholder-slate-400 outline-none transition focus:border-cyan-400/60 focus:bg-white/[0.07]"
            />
            {searchValue ? (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                /
              </kbd>
            )}
          </form>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-1 ml-auto">
            <Link to="/" className={navLinkClass("/")}>
              <Flame className="h-4 w-4 text-orange-400" />
              Arcade
            </Link>
            <Link to="/rankings" className={navLinkClass("/rankings")}>
              <Trophy className="h-4 w-4 text-amber-400" />
              Rankings
            </Link>
            <Link to="/creators" className={navLinkClass("/creators")}>
              <Users className="h-4 w-4 text-cyan-400" />
              Creators
            </Link>
          </nav>

          {/* Submit CTA */}
          <div className="flex items-center gap-2 ml-auto md:ml-2">
            <Link
              to="/submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-3.5 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110 active:scale-[0.98]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Submit Game</span>
            </Link>
          </div>
        </div>

        {/* Mobile Search + Nav */}
        <div className="flex items-center gap-2 border-t border-white/5 px-4 py-2 sm:hidden">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search games..."
              className="w-full rounded-lg border border-white/10 bg-white/[0.04] py-1.5 pl-9 pr-3 text-sm text-white placeholder-slate-400 outline-none focus:border-cyan-400/60"
            />
          </form>
          <Link to="/rankings" className="rounded-lg bg-white/5 p-2 text-amber-400" title="Rankings">
            <Trophy className="h-4 w-4" />
          </Link>
          <Link to="/creators" className="rounded-lg bg-white/5 p-2 text-cyan-400" title="Creators">
            <Users className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-white/10 bg-[#07090F] mt-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="h-4 w-4 text-cyan-400" />
            <span className="font-display font-semibold text-slate-200">
              Vibescade
            </span>
            <span className="text-slate-600">·</span>
            <span>Curated arcade for playable AI vibecoded web games.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/rankings" className="hover:text-white transition">
              Rankings
            </Link>
            <Link to="/creators" className="hover:text-white transition">
              Top Creators
            </Link>
            <Link to="/submit" className="hover:text-white transition">
              Submit a Game
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 text-slate-500 hover:text-cyan-300 transition"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
