import { getCategoryMeta, getGameCategories, type GameItem } from "./types";

/**
 * Themes people search for. A game that has any of a theme's words in its title,
 * text or tags is found by all of its `names`. The `signs` point to the theme but
 * do not stand for it: a sniper game is a shooter, but a search for "sniper"
 * should not bring up every shooter.
 */
const THEMES: { names: string[]; signs: string[] }[] = [
  {
    names: ["army", "military", "war", "warfare", "soldier"],
    signs: ["sniper", "torpedo", "submarine", "convoy", "gunship", "tank", "navy", "battlefield"],
  },
  {
    names: ["shooter", "gun", "weapon"],
    signs: ["sniper", "torpedo", "cannon", "rifle", "pistol", "fps", "gunship"],
  },
  {
    names: ["car", "driving", "automobile"],
    signs: ["formula", "f1", "rally", "truck", "traffic"],
  },
  { names: ["bike", "bicycle", "cycling"], signs: ["motorbike", "bmx"] },
  {
    names: ["boat", "ship", "sea", "naval", "ocean", "water"],
    signs: ["submarine", "barge", "navy", "sailing", "torpedo"],
  },
  {
    names: ["flying", "flight", "aircraft", "aviation"],
    signs: ["plane", "airplane", "helicopter", "seaplane", "drone", "gunship", "jet"],
  },
  {
    names: ["snow", "winter", "ice"],
    signs: ["snowy", "blizzard", "sled", "ski", "snowboard", "frozen"],
  },
  { names: ["sword", "blade"], signs: ["katana", "samurai"] },
];

/** Other words for the categories. */
const CATEGORY_WORDS: Record<string, string> = {
  fighting: "combat battle",
  racing: "speed",
  puzzle: "brain logic",
  strategy: "tactics",
  multiplayer: "online pvp",
  simulation: "simulator sim",
};

/** Words that say nothing about which game is meant, as in "sports games". */
const FILLER = new Set(
  "a an and are for game games i in me my of on or play playing some that the to video with".split(" "),
);

function toWords(text: string): string[] {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f'’‘]/g, "")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}

/** Cuts a word down so that "shooter", "shooting" and "shoot" are the same. */
function stem(word: string): string {
  const cut = (value: string, ending: RegExp) => {
    const rest = value.replace(ending, "");
    return rest.length >= 3 ? rest : value;
  };
  const singular = /(ss|us|is)$/.test(word) ? word : cut(word, /s$/);
  const base = cut(singular, /(ing|er|e)$/);
  // "sledding" and "sled"
  return base !== singular ? cut(base, /([bdgmnprt])(?=\1$)/) : base;
}

const THEME_STEMS = THEMES.map(({ names, signs }) => ({
  names: names.map(stem),
  triggers: new Set([...names, ...signs].map(stem)),
}));

type SearchableGame = Pick<
  GameItem,
  "title" | "tagline" | "description" | "category" | "moreCategories" | "tags" | "controls"
> & { creator: Pick<GameItem["creator"], "displayName" | "handle"> };

/** Whether a game fits everything in a search, such as "sport" or "army shooter". */
export function matchesSearch(game: SearchableGame, query: string): boolean {
  const typed = toWords(query);
  const wanted = typed.filter((word) => !FILLER.has(word));

  const labels = [game.title, game.creator.displayName, game.creator.handle, ...(game.tags ?? [])].map(
    toWords,
  );
  // Names can be typed without their spaces ("hotrun", "ac130") or in part ("cold bo")
  const compact = typed.join("");
  if (
    compact &&
    labels.some((words) => words.some((_, i) => words.slice(i).join("").startsWith(compact)))
  ) {
    return true;
  }
  // Nothing but filler, such as "games", asks for everything
  if (wanted.length === 0) return typed.length > 0 || query.trim() === "";

  const categories = getGameCategories(game).map(
    (id) => `${getCategoryMeta(id).label} ${CATEGORY_WORDS[id] ?? ""}`,
  );
  // The controls would match nearly any word: "Shift to boost", "N for night view"
  const about = game.description.replace(/^Controls:.*$/gm, "");
  const stems = new Set(
    [
      ...labels.flat(),
      ...toWords([game.tagline, about, ...categories, ...(game.controls ?? [])].join(" ")),
      ...(game.controls?.includes("touch") ? ["mobile", "phone"] : []),
    ].map(stem),
  );
  const themes = THEME_STEMS.filter(({ triggers }) => [...triggers].some((word) => stems.has(word)));
  for (const { names } of themes) names.forEach((name) => stems.add(name));

  const nameWords = labels.flat();
  return wanted.every(
    (word) => stems.has(stem(word)) || nameWords.some((name) => name.startsWith(word)),
  );
}
