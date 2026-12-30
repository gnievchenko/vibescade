import React from "react";
import { Link } from "react-router-dom";
import { scoresReachable } from "../lib/scores";

const ROW_COLORS = ["text-sun", "text-white", "text-[#ff5f9a]", "text-aqua"];

export function pixelRowColor(index: number): string {
  return ROW_COLORS[index % ROW_COLORS.length];
}

export interface PixelRow {
  key: string;
  to: string;
  name: string;
  score: number;
}

/** Arcade high-score screen. */
export const PixelTable: React.FC<{
  title: string;
  titleClass: string;
  moreTo: string;
  /** What the score counts, such as "plays". */
  unit: string;
  rows: PixelRow[];
}> = ({ title, titleClass, moreTo, unit, rows }) => (
  <div>
    <h3
      className={`text-center font-pixel text-[clamp(20px,2.2vw,28px)] leading-tight ${titleClass}`}
    >
      {title}
    </h3>
    {rows.length === 0 && (
      <p className="mt-7 text-center text-lilac">{scoresReachable
          ? `No ${unit} yet. Yours could be the first.`
          : "Scores can’t be loaded right now."}</p>
    )}
    <ol className="mt-7 font-pixel text-[clamp(11px,1.15vw,14px)] leading-normal">
      {rows.map((row, idx) => (
        <li key={row.key}>
          <Link
            to={row.to}
            className={`grid grid-cols-[28px_minmax(0,1fr)_auto] gap-3 py-3 hover:bg-ink ${pixelRowColor(idx)}`}
          >
            <span>{idx + 1}</span>
            <span>{row.name}</span>
            <span>{row.score.toLocaleString("en-US")}</span>
          </Link>
        </li>
      ))}
    </ol>
    <p className="mt-5 text-center">
      <Link to={moreTo} className="underline underline-offset-4 hover:text-sun">
        See all
      </Link>
    </p>
  </div>
);
