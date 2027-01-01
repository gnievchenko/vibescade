import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CircleUserRound, Menu, X } from "lucide-react";
import { useAccount } from "../lib/account";
import { HAS_SCORES } from "../lib/demoMode";
import { EnjoyedPrompt } from "./EnjoyedPrompt";
import { Footer } from "./Footer";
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
    ["/about", "About"],
  ];

  const account = useAccount().state;
  const accountLabel = account === "in" ? "Your account" : account === "out" ? "Sign in" : "";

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
        <div className="mx-auto flex max-w-[1280px] items-center gap-3 px-5 py-2 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-6 md:py-3">
          <Link
            to="/"
            onClick={() => window.scrollTo(0, 0)}
            className={`mr-auto min-w-0 transition-[opacity,visibility] duration-200 motion-reduce:transition-none md:shrink-0 ${
              hasHero && !pastHero ? "invisible opacity-0" : ""
            }`}
            aria-label="Vibescade home"
          >
            <Logo className="block h-auto w-[137px] max-w-full md:h-7 md:w-auto lg:h-9" />
          </Link>

          <nav className="hidden items-center gap-5 whitespace-nowrap md:flex">
            {links.map(([to, label]) => (
              <Link key={to} to={to} className={navLinkClass(to)}>
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-4 md:justify-self-end">
            {accountLabel && (
              <Link
                to="/account"
                aria-label={accountLabel}
                className="hidden min-h-11 items-center gap-2 whitespace-nowrap font-semibold hover:text-sun md:flex"
              >
                <CircleUserRound aria-hidden="true" className="h-6 w-6" />
                {account === "out" && <span className="hidden lg:inline">Sign in</span>}
              </Link>
            )}
            <Link
              to="/submit"
              className="btn btn-hot whitespace-nowrap px-3 text-[15px] md:px-5 md:text-base"
            >
              Submit a game
            </Link>
          </div>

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
            {accountLabel && (
              <Link
                to="/account"
                onClick={() => setMenuOpen(false)}
                className={navLinkClass("/account")}
              >
                {accountLabel}
              </Link>
            )}
            <SearchForm className="mt-4" />
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <Footer />
      <EnjoyedPrompt />
    </div>
  );
};
