/** Pixel sprite helpers for Dreamlit Café sheet assets. */

export const CHAR_FRAME_W = 16;
export const CHAR_FRAME_H = 24;
export const CHAR_SHEET = '/assets/characters-sheet.png';

/**
 * characters-sheet.png is a 16×24 grid.
 * Columns 0–10 = unique characters.
 * Rows (approximate RPG packing):
 *  0 front idle, 1 back idle, 2 side idle, 3 side walk, 4 front walk, 5 back walk
 */
export type CharFacing = 'front' | 'back' | 'side';
export type CharPose = 'idle' | 'walk';

export const charFrameRow = (facing: CharFacing, pose: CharPose): number => {
  if (facing === 'front') return pose === 'walk' ? 4 : 0;
  if (facing === 'back') return pose === 'walk' ? 5 : 1;
  return pose === 'walk' ? 3 : 2;
};

export const charSheetPosition = (col: number, row: number) =>
  `-${col * CHAR_FRAME_W}px -${row * CHAR_FRAME_H}px`;

export const drinkSrc = (sprite: string) => `/assets/${sprite}.png`;

export const decoSrc = (name: string) => `/assets/${name}.png`;
