export type Sin = "wrath" | "lust" | "sloth" | "glut" | "gloom" | "pride" | "envy";
export type Keyword =
  | "burn" | "bleed" | "tremor" | "rupture" | "sinking"
  | "poise" | "charge" | "blunt" | "slash" | "pierce" | "none";

export interface EgoGift {
  id: string;
  nameEN: string;
  tier: number;
  sin: Sin;
  keyword: Keyword;
  grade1EN: string;
  grade2EN: string;
  grade3EN: string;
  obtainEN: string;
}

export interface Status {
  id: string;
  nameEN: string;
  descriptionEN: string;
}

export const SINS: Sin[] = ["wrath", "lust", "sloth", "glut", "gloom", "pride", "envy"];

export const STATUS_KEYWORDS: Keyword[] = [
  "burn", "bleed", "tremor", "rupture", "sinking", "poise", "charge",
];
export const DMG_KEYWORDS: Keyword[] = ["blunt", "slash", "pierce"];
export const ALL_FILTERABLE_KEYWORDS: Keyword[] = [...STATUS_KEYWORDS, ...DMG_KEYWORDS];

export const SIN_LABELS: Record<Sin, string> = {
  wrath: "Wrath", lust: "Lust", sloth: "Sloth", glut: "Gluttony",
  gloom: "Gloom", pride: "Pride", envy: "Envy",
};

export const KEYWORD_LABELS: Record<Keyword, string> = {
  burn: "Burn", bleed: "Bleed", tremor: "Tremor", rupture: "Rupture",
  sinking: "Sinking", poise: "Poise", charge: "Charge",
  blunt: "Blunt", slash: "Slash", pierce: "Pierce", none: "Keywordless",
};

export const SIN_IMAGE_URLS: Record<Sin, string> = {
  wrath: "https://gll-fun.com/images/sins/wrath.webp",
  lust:  "https://gll-fun.com/images/sins/lust.webp",
  sloth: "https://gll-fun.com/images/sins/sloth.webp",
  glut:  "https://gll-fun.com/images/sins/glut.webp",
  gloom: "https://gll-fun.com/images/sins/gloom.webp",
  pride: "https://gll-fun.com/images/sins/pride.webp",
  envy:  "https://gll-fun.com/images/sins/envy.webp",
};

export const KEYWORD_IMAGE_URLS: Record<Keyword, string> = {
  burn:    "https://gll-fun.com/images/tags/burn.webp",
  bleed:   "https://gll-fun.com/images/tags/bleed.webp",
  tremor:  "https://gll-fun.com/images/tags/tremor.webp",
  rupture: "https://gll-fun.com/images/tags/rupture.webp",
  sinking: "https://gll-fun.com/images/tags/sinking.webp",
  poise:   "https://gll-fun.com/images/tags/poise.webp",
  charge:  "https://gll-fun.com/images/tags/charge.webp",
  blunt:   "https://gll-fun.com/images/dmg-type/blunt.webp",
  slash:   "https://gll-fun.com/images/dmg-type/slash.webp",
  pierce:  "https://gll-fun.com/images/dmg-type/pierce.webp",
  none:    "https://gll-fun.com/images/md-filter/none.webp",
};

export const TIER_LABELS: Record<number, string> = {
  0: "Special", 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "EX",
};

export const TIER_COLORS: Record<number, string> = {
  0: "text-muted-foreground",
  1: "text-sky-400",
  2: "text-green-400",
  3: "text-amber-400",
  4: "text-orange-400",
  5: "text-red-400",
  6: "text-purple-400",
};

export function getGiftImageUrl(id: string): string {
  return `https://gll-fun.com/images/md-gifts/${id}.webp`;
}

export function isFuseOnly(gift: EgoGift): boolean {
  return typeof gift.obtainEN === "string" && gift.obtainEN.startsWith("Fuse");
}

export function isUpgradable(gift: EgoGift): boolean {
  return Boolean(gift.grade2EN && gift.grade2EN.trim() !== "");
}

export function maxGrade(gift: EgoGift): number {
  if (gift.grade3EN && gift.grade3EN.trim() !== "") return 3;
  if (gift.grade2EN && gift.grade2EN.trim() !== "") return 2;
  return 1;
}
