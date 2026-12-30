import type { JieqiPieceKind, JieqiSide } from "./jieqi-online";

/** R2 `play-games/jieqi/{version}/`，素材由 admin/scripts/play-games/jieqi/build-assets.mjs 生成 */
export const JIEQI_ASSET_VERSION = "v3";

export const JIEQI_GLYPH_FONT_FAMILY = "MGs Jieqi Glyph";

export type JieqiSoundName =
  | "select"
  | "move"
  | "capture"
  | "check"
  | "invalid"
  | "start"
  | "win"
  | "lose";

export const JIEQI_SOUND_NAMES: JieqiSoundName[] = [
  "select",
  "move",
  "capture",
  "check",
  "invalid",
  "start",
  "win",
  "lose",
];

/** 对局面板里的吃子小棋子 */
export interface JieqiCapturedChip {
  key: string;
  glyph: string;
  side: JieqiSide;
}

export interface JieqiAssetUrls {
  boardWood: string;
  frameWood: string;
  glyphFont: string;
  soundBase: string;
}

export function buildJieqiAssetUrls(r2Domain?: string | null): JieqiAssetUrls | null {
  const domain = String(r2Domain ?? "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  if (!domain) return null;
  const base = `https://${domain}/play-games/jieqi/${JIEQI_ASSET_VERSION}`;
  return {
    boardWood: `${base}/textures/board-wood.webp`,
    frameWood: `${base}/textures/frame-rosewood.webp`,
    glyphFont: `${base}/fonts/jieqi-glyphs.woff2`,
    soundBase: `${base}/sfx`,
  };
}

/** 棋盘上始终用汉字棋子（象棋通行做法），繁体界面用繁体字形；文字说明仍走 i18n */
const SIMPLIFIED_GLYPHS: Record<JieqiSide, Record<JieqiPieceKind, string>> = {
  red: { general: "帅", advisor: "仕", elephant: "相", horse: "马", rook: "车", cannon: "炮", soldier: "兵" },
  black: { general: "将", advisor: "士", elephant: "象", horse: "马", rook: "车", cannon: "炮", soldier: "卒" },
};

const TRADITIONAL_GLYPHS: Record<JieqiSide, Record<JieqiPieceKind, string>> = {
  red: { general: "帥", advisor: "仕", elephant: "相", horse: "傌", rook: "俥", cannon: "炮", soldier: "兵" },
  black: { general: "將", advisor: "士", elephant: "象", horse: "馬", rook: "車", cannon: "砲", soldier: "卒" },
};

function isTraditionalLocale(locale: string) {
  return locale === "zh-TW";
}

export function getJieqiGlyph(side: JieqiSide, type: JieqiPieceKind, locale: string) {
  return (isTraditionalLocale(locale) ? TRADITIONAL_GLYPHS : SIMPLIFIED_GLYPHS)[side][type];
}

export function getJieqiRiverGlyphs(locale: string): [string, string] {
  return isTraditionalLocale(locale) ? ["楚河", "漢界"] : ["楚河", "汉界"];
}

/** 棋子木纹偏移：取 id 里的开局阵位部分，SSR 与客户端洗牌结果不同也能保持一致 */
export function getJieqiGrainOffset(pieceId: string) {
  const seed = pieceId.split("-").slice(0, 3).join("-");
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const value = hash >>> 0;
  return { x: value % 100, y: (value >>> 8) % 100 };
}

export async function loadJieqiGlyphFont(url?: string | null) {
  if (!import.meta.client || !url || typeof FontFace === "undefined" || !document.fonts) return;
  let registered = false;
  document.fonts.forEach((existing) => {
    if (existing.family.replace(/["']/g, "") === JIEQI_GLYPH_FONT_FAMILY) registered = true;
  });
  if (registered) return;
  const face = new FontFace(JIEQI_GLYPH_FONT_FAMILY, `url("${url}") format("woff2")`, { display: "swap" });
  document.fonts.add(face);
  try {
    await face.load();
  } catch {
    document.fonts.delete(face);
  }
}
