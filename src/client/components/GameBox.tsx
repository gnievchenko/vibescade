import React from "react";
import { getCategoryLabels } from "../../shared/types";
import { areaStyle, BOX_DESIGNS, cropStyle, type BoxedGame } from "./boxDesigns";
import { getCategoryColor } from "./CategoryIcon";

interface GameBoxProps {
  game: BoxedGame;
  rank?: number;
  /** Laid over the art, such as the gameplay clip. */
  overArt?: React.ReactNode;
  stickers?: React.ReactNode;
}

/**
 * The box a game comes in: its own design from boxDesigns.tsx, the cover its creator
 * sent, or the plain house box in its category's colour. Fills the width it is given.
 */
export const GameBox: React.FC<GameBoxProps> = ({ game, rank, overArt, stickers }) => {
  const design = BOX_DESIGNS[game.slug];
  const labels = getCategoryLabels(game);

  return (
    <span className="game-box">
      <span
        className={`box-spine ${design?.spine ?? `${getCategoryColor(game.category)} text-night`}`}
      >
        <span>{labels}</span>
        {rank !== undefined && <span>No. {rank}</span>}
      </span>

      <span className={`box-front ${design?.front ?? "bg-ink text-white"}`}>
        {design ? (
          <>
            <span className="sr-only">{game.title}</span>
            <span
              className={`absolute overflow-hidden ${design.art.className ?? ""}`}
              style={areaStyle(design.art)}
            >
              <img
                src={design.art.src ?? game.thumbnailUrl}
                alt=""
                loading="lazy"
                className="absolute left-0 top-0 h-auto"
                style={cropStyle(design.art.crop)}
              />
              {overArt}
            </span>
            <span aria-hidden="true">{design.print(game)}</span>
          </>
        ) : game.coverUrl ? (
          <>
            <span className="sr-only">{game.title}</span>
            <img
              src={game.coverUrl}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
            {overArt}
          </>
        ) : (
          <span className="flex h-full flex-col">
            <strong className="heading line-clamp-3 shrink-0 px-[5cqw] pb-[5cqw] pt-[4.5cqw] text-[10.5cqw]">
              {game.title}
            </strong>
            <span className="relative min-h-0 flex-1 overflow-hidden">
              <img
                src={game.thumbnailUrl}
                alt=""
                loading="lazy"
                style={{ objectPosition: game.thumbnailPosition }}
                className="absolute inset-0 h-full w-full object-cover"
              />
              {overArt}
            </span>
          </span>
        )}
        {stickers && (
          <span
            className="absolute right-2 flex flex-col items-end gap-1.5 text-[13px] font-bold leading-none text-night"
            style={{ top: `${design?.stickerTop ?? (design || game.coverUrl ? 4 : 22)}cqw` }}
          >
            {stickers}
          </span>
        )}
        <span aria-hidden="true" className="box-sheen" />
      </span>
    </span>
  );
};
