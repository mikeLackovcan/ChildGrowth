import { distance, solveLimb, type FighterPose, type Point } from './fighterRigging';
import type { AtlasRegion, BoneAnchors } from '../constants/fighterAtlases';

export const DEFAULT_BONE_ANCHORS: BoneAnchors = [0.5, 0.16, 0.5, 0.84];

export function texturedHandAngle(arm: FighterPose['frontArm'], weaponAngle: number, gripMix: number) {
  const forearm = Math.atan2(arm.end.y - arm.joint.y, arm.end.x - arm.joint.x);
  const delta = weaponAngle * Math.PI / 180 - forearm;
  // Shortest arc: changing hand layering at half grip must not snap the wrist.
  return (forearm + Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.max(0, Math.min(1, gripMix))) * 180 / Math.PI;
}

/** Keep the authored palm on the weapon socket and connect the forearm to
 * the wrist in that SAME rotated image. The socket never changes combat reach. */
export function texturedHandAttachment(grip: Point, angle: number, width = 1) {
  const size = { width: 17 * width, height: 19 * width };
  const rotation = angle - 90;
  const radians = rotation * Math.PI / 180;
  const sprite = { x: -size.width * 0.5, y: -size.height * 0.6 };
  const wx = size.width * (0.42 - 0.5), wy = size.height * (0.16 - 0.6);
  return { size, sprite, rotation, origin: grip, inset: Math.hypot(wx, wy),
    wrist: { x: grip.x + Math.cos(radians) * wx - Math.sin(radians) * wy,
      y: grip.y + Math.sin(radians) * wx + Math.cos(radians) * wy } };
}

/** Solve to the socket in the artwork. The authored reach envelope still
 * positions the sole/palm. At its extreme, allow the projected upper segment
 * to accommodate the socket so neither the planted boot nor the grip slips. */
export function solveSkinLimb(limb: FighterPose['frontArm'], socket: Point, socketInset: number, bend: -1 | 1) {
  const lowerLength = distance(limb.joint, limb.end) - socketInset;
  const reach = distance(limb.root, socket);
  const nominalUpper = distance(limb.root, limb.joint);
  const upper = Math.max(Math.abs(reach - lowerLength) + 0.001,
    Math.min(nominalUpper, reach + lowerLength - 0.001));
  return solveLimb(limb.root, socket, upper, lowerLength, bend);
}

/** A small skin mesh reuses the original torso pixels. Its boundaries follow
 * the solved shoulder/pelvis, so bending never detaches the shirt from the hips.
 * This is art-directed foreshortening, not a change to collision geometry. */
export function torsoSkinMesh(region: AtlasRegion, pose: FighterPose) {
  const [rx, ry, rw, rh] = region;
  const { shoulder: s, hip: h, body } = pose;
  const dx = h.x - s.x, dy = h.y - s.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const ux = dy / length, uy = -dx / length;
  const extension = Math.max(0, Math.min(1, (pose.frontArm.end.x - s.x - 25) / 35));
  const chestWidth = 1 - extension * 0.23;
  const bend = Math.max(-5, Math.min(5, dx * 0.2));
  const rows = Array.from({ length: 5 }, (_, i) => {
    const t = i / 4;
    const along = -5 + t * (length + 9);
    const bow = Math.sin(t * Math.PI) * bend;
    const half = 22 * body.width * (chestWidth + (1 - chestWidth) * t);
    const cx = s.x + dx / length * along + ux * bow;
    const cy = s.y + dy / length * along + uy * bow;
    const chestTurn = 0.28 + 0.22 * extension * (1 - t);
    return [-1, 0, 1].map(side => ({
      source: { x: rx + (side + 1) / 2 * rw, y: ry + t * rh },
      target: { x: cx + ux * half * (side || chestTurn), y: cy + uy * half * (side || chestTurn) },
    }));
  });
  return triangulateSkin(rows);
}

function triangulateSkin(rows: { source: Point; target: Point }[][]) {
  return rows.slice(0, -1).flatMap((row, i) => {
    const next = rows[i + 1];
    return row.slice(0, -1).flatMap((_, col) => [[row[col], row[col + 1], next[col]], [row[col + 1], next[col + 1], next[col]]]).map(vertices => {
      const [a, b, c] = vertices.map(v => v.source);
      const [p, q, r] = vertices.map(v => v.target);
      const det = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      const m0 = ((q.x - p.x) * (c.y - a.y) - (r.x - p.x) * (b.y - a.y)) / det;
      const m1 = ((q.y - p.y) * (c.y - a.y) - (r.y - p.y) * (b.y - a.y)) / det;
      const m2 = ((r.x - p.x) * (b.x - a.x) - (q.x - p.x) * (c.x - a.x)) / det;
      const m3 = ((r.y - p.y) * (b.x - a.x) - (q.y - p.y) * (c.x - a.x)) / det;
      return { vertices, matrix: [m0, m1, m2, m3, p.x - m0 * a.x - m2 * a.y, p.y - m1 * a.x - m3 * a.y] };
    });
  });
}

export { texturedBootAngle, texturedBootAttachment } from './fighterBoot';
/** Affine skin attachment: map the two authored joint centers in a photographed
 * limb to the two solved rig joints. Corrects slanted source art without moving
 * the skeleton. Longitudinal length and perpendicular thickness are independent.
 * SVG matrix order is [a, b, c, d, e, f]. */
export function textureBoneMatrix(region: AtlasRegion, anchors: BoneAnchors, root: Point, end: Point, thickness: number) {
  const [, , width, height] = region;
  const px = anchors[0] * width, py = anchors[1] * height;
  const dx = (anchors[2] - anchors[0]) * width, dy = (anchors[3] - anchors[1]) * height;
  const sourceLength = Math.max(1e-8, Math.hypot(dx, dy));
  const ux = dx / sourceLength, uy = dy / sourceLength;
  const tx = end.x - root.x, ty = end.y - root.y;
  const targetLength = Math.hypot(tx, ty);
  const vx = targetLength > 1e-8 ? tx / targetLength : 0;
  const vy = targetLength > 1e-8 ? ty / targetLength : 1;
  const along = targetLength / sourceLength, across = thickness / width;
  const a = along * vx * ux + across * vy * uy;
  const b = along * vy * ux - across * vx * uy;
  const c = along * vx * uy - across * vy * ux;
  const d = along * vy * uy + across * vx * ux;
  return [a, b, c, d, root.x - a * px - c * py, root.y - b * px - d * py] as const;
}

/** Bias the cloth above the shoulder socket toward the collar. Fade the
 * displacement to zero at the authored shoulder row so the elbow stays aligned. */
export function sleeveSkinMesh(region: AtlasRegion, anchors: BoneAnchors, root: Point, elbow: Point,
  thickness: number, spineAngle: number) {
  const [rx, ry, width, height] = region;
  const [a, b, c, d, tx, ty] = textureBoneMatrix(region, anchors, root, elbow, thickness);
  const length = Math.max(0.001, distance(root, elbow));
  const cap = anchors[1] * height * Math.hypot(c, d) * 0.35;
  const dx = cap * ((elbow.x - root.x) / length - Math.sin(spineAngle));
  const dy = cap * ((elbow.y - root.y) / length - Math.cos(spineAngle));
  return triangulateSkin([0, anchors[1], 1].map(row => [0, width].map(x => {
    const y = row * height;
    return { source: { x: rx + x, y: ry + y },
      target: { x: a*x + c*y + tx + (row === 0 ? dx : 0),
        y: b*x + d*y + ty + (row === 0 ? dy : 0) } };
  })));
}
