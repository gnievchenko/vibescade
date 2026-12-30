import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LayoutGrid, X } from "lucide-react";
import {
  GAME_CATEGORIES,
  getCategoryMeta,
  getGameCategories,
  type GameItem,
  type HomePayload,
} from "../../shared/types";
import { HAS_SCORES, IS_DEMO, TAKES_SUBMISSIONS } from "../lib/demoMode";
import { api } from "../lib/api";
import { CategoryIcon } from "../components/CategoryIcon";
import { GameCard } from "../components/GameCard";
import { HeroSpotlight } from "../components/HeroSpotlight";
import { RankingsPanel } from "../components/RankingsPanel";
import { TapeCard } from "../components/TapeCard";

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") || "";
  const activeQuery = searchParams.get("q") || "";
  const activeSort =
    (searchParams.get("sort") as "hottest" | "most-played" | "newest") ||
    "hottest";

  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [searchResults, setSearchResults] = useState<GameItem[]>([]);
  const [categoryGames, setCategoryGames] = useState<GameItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const shelfRef = useRef<HTMLElement>(null);
  const homeShown = useRef(false);

  // A search gets its own results page
  useEffect(() => {
    if (!activeQuery) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getGames({
        category: activeCategory || undefined,
        q: activeQuery,
        sort: activeSort,
      })
      .then((res) => {
        if (!cancelled) setSearchResults(res.games);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Failed to load games");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeQuery, activeSort]);

  useEffect(() => {
    if (activeQuery) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getHome()
      .then((res) => {
        if (!cancelled) setHomeData(res);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Failed to load arcade");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeQuery]);

  // A category filters the homepage shelf in place. The static site already has
  // every game; the full site's homepage only has the hottest, so it asks for the rest.
  useEffect(() => {
    setCategoryGames(null);
    if (IS_DEMO || activeQuery || !activeCategory) return;
    let cancelled = false;
    setError("");
    api
      .getGames({ category: activeCategory, sort: activeSort })
      .then((res) => {
        if (!cancelled) setCategoryGames(res.games);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Failed to load games");
      });
    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeQuery, activeSort]);

  // Opening a category from another page lands on the shelf, not on the hero above it
  useEffect(() => {
    if (activeQuery) {
      homeShown.current = false;
      return;
    }
    if (!homeData || homeShown.current) return;
    homeShown.current = true;
    const shelf = shelfRef.current;
    if (activeCategory && shelf && shelf.getBoundingClientRect().top > 0) {
      shelf.scrollIntoView();
    }
  }, [activeCategory, activeQuery, homeData]);

  const shelfGames = !activeCategory
    ? homeData?.hottest
    : (categoryGames ??
      homeData?.hottest.filter((game) =>
        getGameCategories(game).some((id) => id === activeCategory),
      ));
  const shelfLoading = !IS_DEMO && Boolean(activeCategory) && !categoryGames && !error;

  const selectCategory = (catId: string) => {
    const next = new URLSearchParams(searchParams);
    if (catId) {
      next.set("category", catId);
    } else {
      next.delete("category");
    }
    setSearchParams(next);
  };

  const selectSort = (sort: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("sort", sort);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  const categoryRail = (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => selectCategory("")}
        aria-pressed={!activeCategory}
        className={`chip ${!activeCategory ? "chip-on" : ""}`}
      >
        <LayoutGrid aria-hidden="true" className="h-5 w-5" />
        All games
      </button>
      {GAME_CATEGORIES.map((cat) => (
        <button
          key={cat.id}
          type="button"
          onClick={() => selectCategory(cat.id)}
          aria-pressed={activeCategory === cat.id}
          className={`chip ${activeCategory === cat.id ? "chip-on" : ""}`}
        >
          <CategoryIcon category={cat.id} />
          {cat.label}
        </button>
      ))}
    </div>
  );

  const sortRail = !IS_DEMO && (
    <div className="flex flex-wrap gap-2">
      {[
        { id: "hottest", label: "Hottest" },
        { id: "most-played", label: "Most played" },
        { id: "newest", label: "Newest" },
      ].map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => selectSort(opt.id)}
          aria-pressed={activeSort === opt.id}
          className={`chip ${activeSort === opt.id ? "chip-on" : ""}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );

  const errorBanner = error && (
    <div role="alert" className="mt-6 bg-hot px-4 py-3 font-semibold text-night">
      {error}
    </div>
  );

  if (activeQuery) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 py-8">
        {categoryRail}
        {errorBanner}

        <div className="mb-6 mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="heading text-[clamp(36px,4vw,50px)]">
              {activeCategory
                ? `${getCategoryMeta(activeCategory).label} games`
                : "Search results"}
            </h1>
            <span className="bg-aqua px-3 py-1 font-semibold text-night">
              “{activeQuery}”
            </span>
            {!loading && (
              <span className="text-lilac">
                {searchResults.length} {searchResults.length === 1 ? "game" : "games"}
              </span>
            )}
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4 hover:text-sun"
            >
              <X aria-hidden="true" className="h-4 w-4" />
              Clear
            </button>
          </div>

          {sortRail}
        </div>

        {loading ? (
          <ShelfSkeleton />
        ) : searchResults.length === 0 && !error ? (
          <div className="panel p-10 text-center">
            <p className="heading text-3xl text-sun">Nothing on this shelf</p>
            <p className="mt-3 text-lilac">
              Try another category, clear your search, or submit your own game.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <button type="button" onClick={clearFilters} className="btn btn-dark">
                Back to all games
              </button>
              <Link to="/submit" className="btn btn-sun">
                Submit a game
              </Link>
            </div>
          </div>
        ) : (
          <div className="shelf-grid">
            {searchResults.map((game, index) => (
              <GameCard
                key={game.id}
                game={game}
                rank={!IS_DEMO && index < 3 ? index + 1 : undefined}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <HeroSpotlight game={homeData?.spotlight ?? null} />

      {homeData && homeData.newest.length > 0 && (
        <section className="bg-peach">
          <div
            className={`mx-auto grid max-w-[1280px] gap-10 px-5 pb-12 pt-11 ${
              HAS_SCORES ? "lg:grid-cols-[minmax(0,1fr)_400px]" : ""
            }`}
          >
            <div className="text-night">
              <h2 className="heading mb-6 text-[clamp(36px,4vw,50px)]">Fresh drops</h2>
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))] max-xl:[&>*:nth-child(n+5)]:hidden">
                {homeData.newest.slice(0, 6).map((game) => (
                  <TapeCard key={game.id} game={game} />
                ))}
              </div>
            </div>
            {HAS_SCORES && (
              <RankingsPanel
                mostPlayed={homeData.mostPlayed}
                mostUpvoted={homeData.mostUpvoted}
              />
            )}
          </div>
        </section>
      )}

      <section
        ref={shelfRef}
        className="mx-auto max-w-[1280px] px-5 pb-6 pt-10 sm:scroll-mt-14"
      >
        {categoryRail}
        {errorBanner}
        <div className="mb-6 mt-8 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <h2 className="heading text-[clamp(36px,4vw,50px)]">
              {activeCategory
                ? `${getCategoryMeta(activeCategory).label} games`
                : IS_DEMO
                  ? "On the shelves"
                  : "Hottest games"}
            </h2>
            <span role="status" className="text-lilac">
              {activeCategory && shelfGames && !shelfLoading
                ? `${shelfGames.length} ${shelfGames.length === 1 ? "game" : "games"}`
                : ""}
            </span>
          </div>
          {activeCategory
            ? sortRail
            : !IS_DEMO && (
                <Link
                  to="/rankings?tab=hottest"
                  className="font-semibold underline underline-offset-4 hover:text-sun"
                >
                  See the full chart
                </Link>
              )}
        </div>
        {/* The minimum height keeps the page from jumping when a category has few games */}
        <div className="min-h-[60vh]">
          {!shelfGames ? (
            loading && <ShelfSkeleton />
          ) : shelfGames.length > 0 ? (
            <div className="shelf-grid">
              {shelfGames.map((game, i) => (
                <GameCard
                  key={game.id}
                  game={game}
                  rank={IS_DEMO || activeCategory ? undefined : i + 1}
                />
              ))}
            </div>
          ) : shelfLoading ? (
            <ShelfSkeleton />
          ) : (
            activeCategory &&
            !error && (
              <div className="panel p-10 text-center">
                <p className="heading text-3xl text-sun">Nothing on this shelf yet</p>
                <p className="mt-3 text-lilac">
                  Try another category, or submit your own game.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => selectCategory("")}
                    className="btn btn-dark"
                  >
                    Back to all games
                  </button>
                  <Link to="/submit" className="btn btn-sun">
                    Submit a game
                  </Link>
                </div>
              </div>
            )
          )}
        </div>
      </section>

      <section className="bg-hot text-night">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-5 py-11">
          <div className="max-w-[640px]">
            <h2 className="heading text-[clamp(34px,4vw,48px)]">
              Vibecoded a game?
            </h2>
            <p className="mt-2 text-[19px] font-medium">
              {!TAKES_SUBMISSIONS
                ? "Submissions open soon. We are starting with a hand-picked shelf."
                : IS_DEMO
                  ? "Send us the link and a gameplay video. No account needed."
                  : "Send your link, a thumbnail and a short clip. No account needed, reviewed daily."}
            </p>
          </div>
          <Link
            to="/submit"
            className="btn btn-sun px-8 text-[22px]"
          >
            Submit
          </Link>
        </div>
      </section>
    </>
  );
};

const ShelfSkeleton: React.FC = () => (
  <div className="shelf-grid motion-safe:animate-pulse" aria-label="Loading games">
    {Array.from({ length: 5 }).map((_, i) => (
      <div key={i} className="pb-16">
        <div className="aspect-[3/4] bg-panel" />
        <div className="shelf-edge" />
      </div>
    ))}
  </div>
);
