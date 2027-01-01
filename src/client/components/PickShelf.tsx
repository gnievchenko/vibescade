import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GameItem } from "../../shared/types";
import { StaffPick } from "./StaffPick";

const ARROW = "btn btn-sun pick-arrow w-11 px-0";

/** The staff picks in one row, with arrows when there are more than fit. Phones swipe instead. */
export const PickShelf: React.FC<{ games: GameItem[]; newSlugs: Set<string> }> = ({
  games,
  newSlugs,
}) => {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  const look = () => {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((was) => (was.left === left && was.right === right ? was : { left, right }));
  };

  useEffect(() => {
    look();
    const observer = new ResizeObserver(look);
    if (row.current) observer.observe(row.current);
    return () => observer.disconnect();
  }, [games.length]);

  const turn = (direction: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction * (el.clientWidth - 40),
      behavior: still ? "instant" : "smooth",
    });
  };

  return (
    <div className="pick-shelf-frame">
      <div ref={row} onScroll={look} className="pick-shelf">
        {games.map((game) => (
          <StaffPick key={game.id} game={game} isNew={newSlugs.has(game.slug)} />
        ))}
      </div>
      {more.left && (
        <button
          type="button"
          onClick={() => turn(-1)}
          aria-label="Previous picks"
          className={`${ARROW} -left-2`}
        >
          <ChevronLeft aria-hidden="true" className="h-7 w-7" strokeWidth={3} />
        </button>
      )}
      {more.right && (
        <button
          type="button"
          onClick={() => turn(1)}
          aria-label="More picks"
          className={`${ARROW} -right-2`}
        >
          <ChevronRight aria-hidden="true" className="h-7 w-7" strokeWidth={3} />
        </button>
      )}
    </div>
  );
};
