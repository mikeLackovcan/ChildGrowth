import type { Point } from './fighterRigging';

/** Plant the sole flat, then gradually release the ankle as the foot lifts.
 * A normalized shin direction avoids atan2's +/-180 degree branch cut during
 * tucked jumps. This is cosmetic only: ankle/foot contact anchors never move. */
export function texturedBootAngle(knee: Point, ankle: Point, airborneHeight = 0): number {
  const dx = ankle.x - knee.x, dy = ankle.y - knee.y;
  const length = Math.hypot(dx, dy);
  const lifted = Math.max(0, Math.min(1, (airborneHeight - ankle.y - 5) / 22));
  const release = lifted * lifted * (3 - 2 * lifted);
  // Follow the lower-leg direction once released from the floor. Keep the
  // denominator positive during tucked/inverted poses to avoid a +/-180 flip.
  const pitch = length > 1e-8 ? -Math.atan2(dx, Math.max(length * 0.25, dy)) * 180 / Math.PI : 0;
  return pitch * release;
}

/** The simulation foot target is five art units above the sole. Both the boot
 * and shin use this one attachment, rather than rotating a boot independently
 * around a point below its cuff. Coordinates are in unmirrored rig space. */
export function texturedBootAttachment(knee: Point, foot: Point, width: number, airborneHeight = 0, roll = 0, pitch?: number) {
  const angle = (pitch ?? texturedBootAngle(knee, foot, airborneHeight)) + roll;
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  const size = { width: 29 * width, height: 22 };
  // Source-art cuff and heel-side sole centers, normalized within the crop.
  const cuff = { x: 0.32, y: 0.14 }, sole = { x: 0.32, y: 0.94 };
  const pivot = (roll > 0 ? 0.55 : -0.23) * size.width;
  const rock = roll * Math.PI / 180;
  const origin = { x: foot.x + pivot * (1 - Math.cos(rock)), y: foot.y + 5 - pivot * Math.sin(rock) };
  const cuffX = (cuff.x - sole.x) * size.width;
  const cuffY = (cuff.y - sole.y) * size.height;
  return {
    angle, origin, size, inset: -cuffY - 5,
    sprite: { x: -sole.x * size.width, y: -sole.y * size.height },
    cuff: { x: origin.x + cos * cuffX - sin * cuffY, y: origin.y + sin * cuffX + cos * cuffY },
  };
}
