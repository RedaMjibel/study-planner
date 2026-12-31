export type Box = { left: number; top: number; width: number; height: number };
type Size = { width: number; height: number };

const GAP = 14;
const EDGE = 16;

const keepWithin = (value: number, size: number, room: number) => Math.max(EDGE, Math.min(value, room - size - EDGE));

/** Where the message goes: beside a menu item, below or above anything else, and in the middle without a target. */
export const place = (target: Box | null, card: Size, screen: Size) => {
  if (!target) return { left: Math.round((screen.width - card.width) / 2), top: Math.round((screen.height - card.height) / 2) };
  const beside = target.left + target.width + GAP;
  const below = target.top + target.height + GAP;
  if (target.left < screen.width / 4 && beside + card.width + EDGE <= screen.width) return { left: beside, top: keepWithin(target.top, card.height, screen.height) };
  const top = below + card.height + EDGE <= screen.height ? below : target.top - GAP - card.height;
  return { left: keepWithin(target.left + target.width / 2 - card.width / 2, card.width, screen.width), top: keepWithin(top, card.height, screen.height) };
};
