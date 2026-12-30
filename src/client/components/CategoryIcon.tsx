import React from "react";
import {
  Crown,
  Flag,
  Joystick,
  Plane,
  Puzzle,
  Stethoscope,
  Swords,
  Users,
  Volleyball,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { GameCategoryId } from "../../shared/types";

const CATEGORY_ICONS: Record<GameCategoryId, LucideIcon> = {
  arcade: Joystick,
  action: Zap,
  "3d-flight": Plane,
  fighting: Swords,
  racing: Flag,
  puzzle: Puzzle,
  strategy: Crown,
  multiplayer: Users,
  sports: Volleyball,
  simulation: Stethoscope,
};

/** Colour of a game's VHS spine and stickers; dark text is readable on all of them. */
const CATEGORY_COLORS: Record<GameCategoryId, string> = {
  arcade: "bg-aqua",
  action: "bg-paper",
  "3d-flight": "bg-hot",
  fighting: "bg-peach",
  racing: "bg-sun",
  puzzle: "bg-peach",
  strategy: "bg-hot",
  multiplayer: "bg-paper",
  sports: "bg-aqua",
  simulation: "bg-sun",
};

export function getCategoryColor(id: GameCategoryId): string {
  return CATEGORY_COLORS[id] ?? "bg-aqua";
}

export const CategoryIcon: React.FC<{
  category: GameCategoryId;
  className?: string;
}> = ({ category, className = "h-5 w-5" }) => {
  const Icon = CATEGORY_ICONS[category] ?? Joystick;
  return <Icon aria-hidden="true" className={className} />;
};
