import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LayoutGrid, X } from "lucide-react";
import {
  GAME_CATEGORIES,
  getCategoryMeta,
  type GameItem,
  type HomePayload,
} from "../../shared/types";
import { HAS_SCORES, IS_DEMO, TAKES_SUBMISSIONS } from "../lib/demoMode";
import { api } from "../lib/api";
import { CategoryIcon } from "../components/CategoryIcon";
import { GameCard } from "../components/GameCard";
import { HeroSpotlight } from "../components/HeroSpotlight";
import { PixelTable } from "../components/PixelTable";
import { TapeCard } from "../components/TapeCard";

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") || "";
  const activeQuery = searchParams.get("q") || "";
  const activeSort =
    (searchParams.get("sort") as "hottest" | "most-played" | "newest") ||
    "hottest";

  const isFiltered = Boolean(activeCategory || activeQuery);

  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [filteredGames, setFilteredGames] = useState<GameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    if (isFiltered) {
      api
        .getGames({
          category: activeCategory || undefined,
          q: activeQuery || undefined,
          sort: activeSort,
        })
        .then((res) => {
          if (!cancelled) setFilteredGames(res.games);
        })
        .catch((err) => {
          if (!cancelled)
            setError(err instanceof Error ? err.message : "Failed to load games");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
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
    }

    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeQuery, activeSort, isFiltered]);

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

  const errorBanner = error && (
    <div role="alert" className="mt-6 bg-hot px-4 py-3 font-semibold text-night">
      {error}
    </div>
  );

  if (isFiltered) {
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
            {activeQuery && (
              <span className="bg-aqua px-3 py-1 font-semibold text-night">
                “{activeQuery}”
              </span>
            )}
            {!loading && (
              <span className="text-lilac">
                {filteredGames.length} {filteredGames.length === 1 ? "game" : "games"}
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

          <div className={IS_DEMO ? "hidden" : "flex flex-wrap gap-2"}>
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
        </div>

        {loading ? (
          <ShelfSkeleton />
        ) : filteredGames.length === 0 && !error ? (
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
            {filteredGames.map((game, index) => (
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

      <section className="mx-auto max-w-[1280px] px-5 pb-6 pt-10">
        {categoryRail}
        {errorBanner}
        <div className="mb-6 mt-8 flex flex-wrap items-end justify-between gap-3">
          <h2 className="heading text-[clamp(36px,4vw,50px)]">
            {IS_DEMO ? "On the shelves" : "Hottest games"}
          </h2>
          {!IS_DEMO && (
            <Link
              to="/rankings?tab=hottest"
              className="font-semibold underline underline-offset-4 hover:text-sun"
            >
              See the full chart
            </Link>
          )}
        </div>
        {homeData ? (
          <div className="shelf-grid">
            {homeData.hottest.map((game, i) => (
              <GameCard key={game.id} game={game} rank={IS_DEMO ? undefined : i + 1} />
            ))}
          </div>
        ) : (
          loading && <ShelfSkeleton />
        )}
      </section>

      {homeData && homeData.newest.length > 0 && (
        <section className="bg-peach text-night">
          <div className="mx-auto max-w-[1280px] px-5 pb-12 pt-11">
            <h2 className="heading mb-6 text-[clamp(36px,4vw,50px)]">Fresh drops</h2>
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))]">
              {homeData.newest.slice(0, 6).map((game) => (
                <TapeCard key={game.id} game={game} />
              ))}
            </div>
          </div>
        </section>
      )}

      {homeData && HAS_SCORES && (
        <section className="bg-void px-5 py-14">
          <h2 className="heading text-center text-[clamp(36px,4vw,50px)]">
            Game rankings
          </h2>
          <div className="mx-auto mt-10 grid max-w-[1240px] gap-14 [grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr))]">
            <PixelTable
              title="Most played"
              titleClass="text-[#ff5f9a]"
              moreTo="/rankings?tab=most-played"
              unit="plays"
              rows={homeData.mostPlayed.slice(0, 8).map((game) => ({
                key: game.id,
                to: `/games/${game.slug}`,
                name: game.title,
                score: game.playCount,
              }))}
            />
            <PixelTable
              title="Most upvoted"
              titleClass="text-aqua"
              moreTo="/rankings?tab=most-upvoted"
              unit="upvotes"
              rows={homeData.mostUpvoted.slice(0, 8).map((game) => ({
                key: game.id,
                to: `/games/${game.slug}`,
                name: game.title,
                score: game.upvoteCount,
              }))}
            />
          </div>
        </section>
      )}

      <section className="bg-hot text-night">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-5 py-11">
          <div className="max-w-[640px]">
            <h2 className="heading text-[clamp(34px,4vw,48px)]">
              Built a vibecoded game?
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
            Submit a game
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
