import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ACCOUNTS_URL } from "../lib/account";
import { HAS_SCORES, IS_DEMO } from "../lib/demoMode";
import { Logo } from "./Logo";

/** `shelf` links open the homepage at the games instead of at the top. */
type FooterLink = { to: string; label: string; shelf?: boolean };

const SECTIONS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Games",
    links: [
      { to: "/", label: "All games", shelf: true },
      ...(IS_DEMO
        ? [
            { to: "/?sort=newest", label: "Recently added", shelf: true },
            { to: "/?show=phone", label: "Mobile-friendly", shelf: true },
          ]
        : []),
      ...(HAS_SCORES
        ? [
            { to: "/rankings", label: "Game rankings" },
            { to: "/rankings?tab=most-played", label: "Most played" },
          ]
        : []),
    ],
  },
  {
    title: "Developers",
    links: [
      { to: "/submit", label: "Submit a game" },
      { to: "/about#submitting", label: "How submitting works" },
      { to: "/creators", label: "Creators" },
      ...(HAS_SCORES ? [{ to: "/rankings?tab=creators", label: "Top creators" }] : []),
      ...(IS_DEMO ? [] : [{ to: "/admin", label: "Admin" }]),
    ],
  },
  {
    title: "About",
    links: [
      { to: "/about", label: "What is Vibescade?" },
      { to: "/about#makers", label: "Who makes the games" },
      ...(HAS_SCORES ? [{ to: "/about#rankings", label: "How rankings work" }] : []),
      ...(ACCOUNTS_URL ? [{ to: "/privacy", label: "Privacy" }] : []),
    ],
  },
];

export const Footer: React.FC = () => {
  const { pathname } = useLocation();

  // A link to the page you are already on would otherwise leave you down here
  const backToTop = ({ to, shelf }: FooterLink) => {
    if (!shelf && !to.includes("#") && to.split("?")[0] === pathname) window.scrollTo(0, 0);
  };

  return (
    <footer className="footer-sunset text-night">
      <div className="mx-auto grid max-w-[1280px] gap-x-16 gap-y-9 px-5 pb-24 pt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pt-16">
        <div>
          <Link to="/" aria-label="Vibescade home" onClick={() => backToTop({ to: "/", label: "" })}>
            <Logo className="-ml-[2%] block h-auto w-full max-w-[480px]" />
          </Link>
          <p className="mt-6 max-w-[26em] text-[19px] font-medium">
            A library of free, browser-based games coded with AI. Developers can submit their games to
            be featured.
          </p>
          <Link
            to="/submit"
            onClick={() => backToTop({ to: "/submit", label: "" })}
            className="btn btn-night mt-6 px-7 text-[19px]"
          >
            Submit a game
          </Link>
        </div>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-6 gap-y-9 border-t-4 border-night pt-9 sm:grid-cols-3 lg:border-t-0 lg:pt-3"
        >
          {SECTIONS.map(({ title, links }) => (
            <div key={title}>
              <h2 className="font-pixel text-sm uppercase">{title}</h2>
              <ul className="mt-3">
                {links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      state={link.shelf ? { toShelf: true } : undefined}
                      onClick={() => backToTop(link)}
                      className="flex min-h-11 items-center text-[17px] font-medium leading-tight decoration-2 underline-offset-4 hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
};
