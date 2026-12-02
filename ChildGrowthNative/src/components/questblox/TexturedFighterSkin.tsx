import React from 'react';
import Svg, { ClipPath, Defs, G, Image, Path, Polygon, Rect } from 'react-native-svg';
import { FighterPose, Point } from '../../utils/fighterRigging';
import { FighterAtlas as Atlas, FighterPart as Part } from '../../constants/fighterAtlases';
import { DEFAULT_BONE_ANCHORS, solveSkinLimb, sleeveSkinMesh, textureBoneMatrix, texturedBootAttachment, texturedHandAttachment, texturedHandAngle, torsoSkinMesh } from '../../utils/atlasRigging';
import { FighterAccessories } from './FighterAccessories';

const Sprite = React.memo(function Sprite({ atlas, part, x, y, width, height }: {
  atlas: Atlas; part: Part; x: number; y: number; width: number; height: number;
}) {
  const id = `part${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const head = part === 'head' ? atlas.combatHead : undefined;
  const region = head?.region ?? atlas.regions[part];
  const [rx, ry, rw, rh] = region;
  return <Svg x={x} y={y} width={width} height={height} viewBox={region.join(' ')} preserveAspectRatio="none">
    <Defs><ClipPath id={id}><Rect x={rx} y={ry} width={rw} height={rh} /></ClipPath></Defs>
    <G clipPath={`url(#${id})`}><Image href={head?.source ?? atlas.source} x={0} y={0} width={head?.size ?? atlas.size} height={head?.size ?? atlas.size} /></G>
  </Svg>;
});

function Segment({ atlas, part, a, b, width }: { atlas: Atlas; part: Part; a: Point; b: Point; width: number }) {
  const region = atlas.regions[part];
  const matrix = textureBoneMatrix(region, atlas.anchors?.[part] ?? DEFAULT_BONE_ANCHORS, a, b, width);
  return <G transform={`matrix(${matrix.join(' ')})`}>
    <Sprite atlas={atlas} part={part} x={0} y={0} width={region[2]} height={region[3]} />
  </G>;
}

export function TexturedHand({ atlas, at, angle, width = 1 }: { atlas: Atlas; at: Point; angle: number; width?: number }) {
  const hand = texturedHandAttachment(at, angle, width);
  return <G transform={`translate(${at.x} ${at.y}) rotate(${hand.rotation})`}>
    <Sprite atlas={atlas} part="hand" x={hand.sprite.x} y={hand.sprite.y} width={hand.size.width} height={hand.size.height} />
  </G>;
}

function Limb({ atlas, limb, width, leg = false, airborneHeight = 0, roll = 0, pitch, handAngle, sleeveSpine, drawHand = true }: {
  atlas: Atlas; limb: FighterPose['frontArm']; width: number; leg?: boolean; airborneHeight?: number; roll?: number; pitch?: number; handAngle?: number; drawHand?: boolean; sleeveSpine?: number;
}) {
  const angle = handAngle ?? Math.atan2(limb.end.y - limb.joint.y, limb.end.x - limb.joint.x) * 180 / Math.PI;
  const boot = leg ? texturedBootAttachment(limb.joint, limb.end, width, airborneHeight, roll, pitch) : undefined;
  const attachment = boot ?? texturedHandAttachment(limb.end, angle, width);
  const socket = 'cuff' in attachment ? attachment.cuff : attachment.wrist;
  const skin = solveSkinLimb(limb, socket, attachment.inset, leg ? -1 : 1);
  return <G>
    {sleeveSpine === undefined ? <Segment atlas={atlas} part={leg ? 'thigh' : 'upperArm'} a={skin.root} b={skin.joint} width={(leg ? 23 : 21) * width} />
      : <SkinMesh atlas={atlas} triangles={sleeveSkinMesh(atlas.regions.upperArm, atlas.anchors?.upperArm ?? DEFAULT_BONE_ANCHORS,
        skin.root, skin.joint, 21 * width, sleeveSpine)} />}
    <Segment atlas={atlas} part={leg ? 'shin' : 'forearm'} a={skin.joint} b={socket} width={(leg ? 20 : 17) * width} />
    {boot ? <G transform={`translate(${boot.origin.x} ${boot.origin.y}) rotate(${boot.angle})`}>
      <Sprite atlas={atlas} part="boot" x={boot.sprite.x} y={boot.sprite.y} width={boot.size.width} height={boot.size.height} />
    </G> : drawHand && <TexturedHand atlas={atlas} at={limb.end} angle={angle} width={width} />}
  </G>;
}

/** Raster materials follow the SAME solved skeleton as the vector skin and hit
 * capsules. Textures never move the skeleton or change damage/reach. */
function SkinMesh({ atlas, triangles }: { atlas: Atlas; triangles: ReturnType<typeof torsoSkinMesh> }) {
  const prefix = `skin${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return <G>{triangles.map((triangle, i) => {
    const id = `${prefix}-${i}`;
    return <G key={i} transform={`matrix(${triangle.matrix.join(' ')})`}>
      <Defs><ClipPath id={id}><Polygon points={triangle.vertices.map(v => `${v.source.x},${v.source.y}`).join(' ')} /></ClipPath></Defs>
      <Image href={atlas.source} width={atlas.size} height={atlas.size} clipPath={`url(#${id})`} />
    </G>;
  })}</G>;
}

export function TexturedFighterSkin({ atlas, pose, scarf = false, reduceMotion = false, deformTorso = false, airborneHeight = 0, footRoll }: { atlas: Atlas; pose: FighterPose; scarf?: boolean; reduceMotion?: boolean; deformTorso?: boolean; airborneHeight?: number; footRoll?: [number, number] }) {
  const w = pose.body.width, s = pose.shoulder, h = pose.hip;
  const spineAngle = Math.atan2(h.y - s.y, h.x - s.x) * 180 / Math.PI - 90;
  const sleeveSpine = deformTorso ? Math.atan2(h.x - s.x, h.y - s.y) : undefined;
  const spineLength = Math.hypot(h.x - s.x, h.y - s.y);
  const head = atlas.head ?? { width: 44, height: 53, top: -31 };
  // Connect the textured head's lower edge to the shoulder even when the head
  // tilts independently. Layer behind the collar and face, not above them.
  const neckOffset = (head.top + head.height - 5) * pose.body.height;
  const headRadians = pose.headTilt * Math.PI / 180;
  const neckX = pose.head.x - Math.sin(headRadians) * neckOffset;
  const neckY = pose.head.y + Math.cos(headRadians) * neckOffset;
  return <G>
    {atlas.accessories && <FighterAccessories family={atlas.accessories} pose={pose} reduceMotion={reduceMotion} />}
    <Limb atlas={atlas} limb={pose.backLeg} width={w} leg roll={footRoll?.[1]} airborneHeight={airborneHeight} />
    <Limb atlas={atlas} limb={pose.backArm} sleeveSpine={sleeveSpine} width={w} handAngle={texturedHandAngle(pose.backArm, pose.weaponAngle, pose.gripMix)} drawHand={pose.gripMix <= 0.5} />
    <Limb atlas={atlas} limb={pose.frontLeg} width={w} leg pitch={pose.bootPitch} roll={footRoll?.[0]} airborneHeight={airborneHeight} />
    <Sprite atlas={atlas} part="hips" x={h.x - 19 * w} y={h.y - 5} width={38 * w} height={20} />
    <Path d={`M${s.x} ${s.y + 2} L${neckX} ${neckY}`} stroke={atlas.neckColor ?? '#c69463'} strokeWidth={12 * w} strokeLinecap="round" />
    {deformTorso ? <SkinMesh atlas={atlas} triangles={torsoSkinMesh(atlas.regions.torso, pose)} /> : <G transform={`translate(${s.x} ${s.y}) rotate(${spineAngle})`}>
      <Sprite atlas={atlas} part="torso" x={-25 * w} y={-5} width={50 * w} height={spineLength + 9} />
    </G>}
    <G transform={`translate(${pose.head.x} ${pose.head.y}) rotate(${pose.headTilt}) scale(${pose.body.height})`}>
      {scarf && !atlas.combatHead && <Path d={`M-18 -13 Q-31 ${-24 + (reduceMotion ? 0 : pose.followThrough)} -42 -16 L-36 -7 Q-28 -16 -18 -10 M-18 -12 Q-29 0 -41 2 L-35 9 Q-24 7 -16 -8`} fill="#7941ad" stroke="#a178d1" strokeWidth={0.7} />}
      <Sprite atlas={atlas} part="head" x={-head.width * (atlas.combatHead?.neckX ?? 0.5)} y={head.top} width={head.width} height={head.height} />
    </G>
    {/* Weapon hands are painted once, over their handle, by FighterRig. */}
    <Limb atlas={atlas} limb={pose.frontArm} sleeveSpine={sleeveSpine} width={w} handAngle={pose.weaponAngle} drawHand={false} />
  </G>;
}
