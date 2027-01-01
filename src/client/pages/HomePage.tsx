import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { Flame, LayoutGrid, Smartphone, Sparkles, Star, X } from "lucide-react";
import {
  GAME_CATEGORIES,
  getCategoryMeta,
  getGameCategories,
  playsOnPhone,
  type GameItem,
  type HomePayload,
} from "../../shared/types";
import { HAS_SCORES, IS_DEMO, TAKES_SUBMISSIONS } from "../lib/demoMode";
import { sortGames } from "../../shared/ranking";
import { api } from "../lib/api";
import { scoresReachable } from "../lib/scores";
import { CategoryIcon } from "../components/CategoryIcon";
import { GameCard } from "../components/GameCard";
import { HeroCarousel } from "../components/HeroCarousel";
import { RankingsPanel } from "../components/RankingsPanel";
import { MiniBox } from "../components/MiniBox";
import { SearchForm } from "../components/SearchForm";

/** How the shelf is arranged, on top of whichever filter is on. The full site has its own sort buttons. */
const VIEWS = [
  { id: "featured", label: "Featured", title: "On the shelves", Icon: Star },
  { id: "hottest", label: "Hottest", title: "Hottest games", Icon: Flame },
  { id: "newest", label: "Recently added", title: "Recently added", Icon: Sparkles },
] as const;

type ViewId = (typeof VIEWS)[number]["id"];

/** Featured opens with the staff picks in carousel order, and keeps the catalog's order after them. */
function arrangeGames(games: GameItem[], view: ViewId, picks: GameItem[]): GameItem[] {
  if (view !== "featured") return sortGames(games, view);
  const place = new Map(picks.map((game, index) => [game.slug, index]));
  const placeOf = (game: GameItem) => place.get(game.slug) ?? picks.length;
  return [...games].sort((a, b) => placeOf(a) - placeOf(b));
}

const NEW_FOR_MS = 14 * 24 * 3_600_000;

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") || "";
  const activeShow = IS_DEMO ? searchParams.get("show") : null;
  const phoneOnly = activeShow === "phone";
  const filtered = Boolean(activeCategory || phoneOnly);
  // "show=new" is the address of the "Just in" filter that Recently added replaced
  const activeView =
    VIEWS.find(
      ({ id }) => id === (activeShow === "new" ? "newest" : searchParams.get("sort")),
    ) ?? VIEWS[0];
  const arranged = IS_DEMO && activeView.id !== "featured";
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
    if ((filtered || arranged) && shelf && shelf.getBoundingClientRect().top > 0) {
      shelf.scrollIntoView();
    }
  }, [filtered, arranged, activeQuery, homeData]);

  // The footer's game links go to the shelf, also when the homepage is already open
  const { key, state } = useLocation();
  const navigationType = useNavigationType();
  const homeLoaded = Boolean(homeData);
  useEffect(() => {
    if (homeLoaded && state?.toShelf && navigationType !== "POP") {
      shelfRef.current?.scrollIntoView();
    }
  }, [key, state, navigationType, homeLoaded]);

  const matchingGames = phoneOnly
    ? homeData?.hottest.filter(playsOnPhone)
    : !activeCategory
      ? homeData?.hottest
      : (categoryGames ??
        homeData?.hottest.filter((game) =>
          getGameCategories(game).some((id) => id === activeCategory),
        ));
  const shelfGames =
    IS_DEMO && matchingGames
      ? arrangeGames(matchingGames, activeView.id, homeData?.curated ?? [])
      : matchingGames;
  const shelfTitle = phoneOnly
    ? "Plays on your phone"
    : activeCategory
      ? `${getCategoryMeta(activeCategory).label} games`
      : IS_DEMO
        ? activeView.title
        : "Hottest games";

  // Only the latest few, so the sticker still says something when many arrive at once
  const newSlugs = new Set(
    homeData?.newest
      .filter((game) => Date.now() - (game.publishedAt ?? game.createdAt) < NEW_FOR_MS)
      .slice(0, 4)
      .map((game) => game.slug),
  );

  // The static site knows every game, so it can leave out categories with nothing in them
  const categories = GAME_CATEGORIES.filter(
    (cat) =>
      !IS_DEMO ||
      !homeData ||
      cat.id === activeCategory ||
      homeData.hottest.some((game) => getGameCategories(game).includes(cat.id)),
  );
  const shelfLoading = !IS_DEMO && Boolean(activeCategory) && !categoryGames && !error;

  /** The current address, with the old "show=new" turned into the view it stands for. */
  const currentParams = () => {
    const next = new URLSearchParams(searchParams);
    if (activeShow === "new") {
      next.delete("show");
      next.set("sort", "newest");
    }
    return next;
  };

  const selectCategory = (catId: string) => {
    const next = currentParams();
    next.delete("show");
    if (catId) {
      next.set("category", catId);
    } else {
      next.delete("category");
    }
    setSearchParams(next);
  };

  const selectPhoneOnly = () => {
    const next = currentParams();
    next.delete("category");
    next.set("show", "phone");
    setSearchParams(next);
  };

  const selectView = (id: ViewId) => {
    const next = currentParams();
    if (id === "featured") next.delete("sort");
    else next.set("sort", id);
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
    <div className="chip-rail">
      <button
        type="button"
        onClick={() => selectCategory("")}
        aria-pressed={!filtered}
        className={`chip ${!filtered ? "chip-on" : ""}`}
      >
        <LayoutGrid aria-hidden="true" className="h-5 w-5" />
        All games
      </button>
      {IS_DEMO && !activeQuery && (
        <button
          type="button"
          onClick={selectPhoneOnly}
          aria-pressed={phoneOnly}
          className={`chip ${phoneOnly ? "chip-on" : ""}`}
        >
          <Smartphone aria-hidden="true" className="h-5 w-5" />
          Mobile-friendly
        </button>
      )}
      {categories.map((cat) => (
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

  const viewTabs = IS_DEMO && (
    <div role="group" aria-label="Arrange games" className="view-tabs">
      {VIEWS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => selectView(id)}
          aria-pressed={activeView.id === id}
          className={`view-tab ${activeView.id === id ? "view-tab-on" : ""}`}
        >
          <Icon aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
          {label}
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
        <SearchForm className="mb-4 md:max-w-[420px]" />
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
      <HeroCarousel games={homeData?.curated ?? []} />

      <section
        ref={shelfRef}
        className="mx-auto max-w-[1280px] scroll-mt-14 px-5 pb-4 pt-4 md:scroll-mt-16"
      >
        {viewTabs}
        {categoryRail}
        {errorBanner}
        <div className="mb-3 mt-4 flex flex-wrap items-center justify-between gap-3 sm:mb-4">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <h2 className="heading text-[clamp(28px,3vw,38px)]">{shelfTitle}</h2>
            <span role="status" className="text-lilac">
              {filtered && shelfGames && !shelfLoading
                ? `${shelfGames.length} ${shelfGames.length === 1 ? "game" : "games"}`
                : ""}
            </span>
            {IS_DEMO && activeView.id === "hottest" && shelfGames && !scoresReachable && (
              <span role="status" className="text-lilac">
                Play counts are not loading right now
              </span>
            )}
          </div>
          <SearchForm className="w-full sm:w-auto sm:max-w-[280px] sm:flex-1" />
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
                  isNew={newSlugs.has(game.slug)}
                  isPick={game.isFeatured}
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

      {!filtered && Boolean(homeData?.collections?.length) && (
        <section className="mx-auto grid max-w-[1280px] gap-x-16 gap-y-8 px-5 pb-14 pt-4 lg:grid-cols-[calc((100%-148px)*3/8+28px)_minmax(0,1fr)]">
          {homeData?.collections?.map(({ title, games }) => (
            <div key={title} className="min-w-0">
              <h2 className="heading mb-4 text-[clamp(26px,2.6vw,34px)]">{title}</h2>
              <div className="mini-shelf">
                {games.map((game) => (
                  <MiniBox key={game.id} game={game} />
                ))}
              </div>
              <div aria-hidden="true" className="shelf-edge" />
            </div>
          ))}
        </section>
      )}

      <section className="bg-dusk">
        <div
          className={`mx-auto grid max-w-[1280px] items-center gap-x-16 gap-y-10 px-5 py-11 ${
            HAS_SCORES ? "lg:grid-cols-2" : ""
          }`}
        >
          {HAS_SCORES && homeData && (
            <RankingsPanel
              mostPlayed={homeData.mostPlayed}
              mostUpvoted={homeData.mostUpvoted}
            />
          )}
          <div>
            <h2 className="heading text-[clamp(34px,4vw,48px)]">Vibecoded a game?</h2>
            <p className="mt-2 text-[19px]">
              {!TAKES_SUBMISSIONS
                ? "Submissions open soon. We are starting with a hand-picked shelf."
                : IS_DEMO
                  ? "Send us the link and a gameplay video. No account needed."
                  : "Send your link, a thumbnail and a short clip. No account needed, reviewed daily."}
            </p>
            <Link to="/submit" className="btn btn-hot mt-6 px-8 text-[22px]">
              Submit
            </Link>
          </div>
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
