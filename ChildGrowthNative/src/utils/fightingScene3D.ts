import * as THREE from 'three';
import { fighterPose, Point, RIG_SCALE } from './fighterRigging';
import { RealTimeFight, RealTimeFighter } from './fightingGame';
import { fightCamera } from './fighterPresentation';

// Art-space joints are shared with collision detection. Depth is visual only:
// fighters cannot dodge an attack by moving outside the 2D combat plane.
const UP = new THREE.Vector3(0, 1, 0);
export function sceneJoint(point: Point, depth = 0) {
  return new THREE.Vector3(point.x * RIG_SCALE, -point.y * RIG_SCALE, depth);
}

export function createFightingScene3D() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101a30');
  scene.fog = new THREE.Fog('#101a30', 160, 290);
  const camera = new THREE.OrthographicCamera(-50, 50, 32.5, -32.5, 1, 400);
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  function geometry<T extends THREE.BufferGeometry>(g: T) { geometries.add(g); return g; }
  function material(color: string, metalness = 0, roughness = 0.65) {
    const m = new THREE.MeshStandardMaterial({ color, metalness, roughness });
    materials.add(m); return m;
  }
  const sphere = geometry(new THREE.SphereGeometry(1, 20, 14));
  const cylinder = geometry(new THREE.CylinderGeometry(1, 1, 1, 12));
  const box = geometry(new THREE.BoxGeometry(1, 1, 1));
  function mesh(parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, scale: number[], at = [0, 0, 0]) {
    const object = new THREE.Mesh(g, m);
    object.scale.set(scale[0], scale[1], scale[2]);
    object.position.set(at[0], at[1], at[2]);
    object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
  }
  scene.add(new THREE.HemisphereLight('#b8d9ff', '#293045', 2));
  const key = new THREE.DirectionalLight('#fff0d8', 3.2);
  key.position.set(20, 75, 55); key.target.position.set(50, 12, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 65, bottom: -65, near: 1, far: 200 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.15;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7ebcff', 2.5);
  rim.position.set(75, 50, -35); scene.add(rim);
  const floor = mesh(scene, box, material('#25364c', 0.2, 0.8), [150, 1, 95], [50, -1.1, -12]);
  floor.castShadow = false;
  const trim = material('#48b8df', 0.5, 0.35);
  mesh(scene, box, trim, [115, 0.15, 0.3], [50, -0.5, 13]);
  mesh(scene, box, trim, [115, 0.15, 0.3], [50, -0.5, -18]);
  const dark = material('#152234', 0.5, 0.55);
  for (let i = 0; i < 9; i++) {
    mesh(scene, box, dark, [8, 22 + (i % 3) * 6, 5], [-7 + i * 14, 9, -47]);
    mesh(scene, box, trim, [0.45, 15, 0.5], [-7 + i * 14, 14, -44]);
  }
  const ring = mesh(scene, geometry(new THREE.RingGeometry(19, 19.15, 64)), trim, [1, 1, 1], [50, -0.48, -2]);
  ring.rotation.x = -Math.PI / 2;

  function createFighter(accent: string) {
    const root = new THREE.Group(); scene.add(root);
    const pivot = new THREE.Group(); root.add(pivot);
    const skin = material('#efbf77', 0, 0.55);
    const suit = material(accent, 0.15, 0.48);
    const trousers = material('#253844');
    const rubber = material('#101a24', 0, 0.85);
    const gold = material('#efb84a', 0.6, 0.33);
    const eye = material('#152236', 0, 0.4);
    const white = material('#eef4ff');
    const torso = mesh(pivot, sphere, suit, [4.6, 6, 2.5]);
    const hips = mesh(pivot, sphere, trousers, [3.8, 2.4, 2.5]);
    const belt = mesh(pivot, sphere, rubber, [4.1, 0.75, 2.65]);
    const buckle = mesh(pivot, box, gold, [1.3, 1, 0.3]);
    const neck = mesh(pivot, sphere, skin, [1.4, 2, 1.4]);
    const head = new THREE.Group(); pivot.add(head);
    mesh(head, sphere, skin, [3.6, 4.5, 3.4]);
    mesh(head, sphere, skin, [2.8, 1.9, 2.7], [0, -2.4, 0.6]);
    mesh(head, sphere, skin, [0.65, 1, 1], [0, -0.2, 3.2]);
    for (const side of [-1, 1]) {
      mesh(head, sphere, skin, [0.65, 1.05, 0.75], [side * 3.4, -0.2, 0]);
      mesh(head, sphere, white, [0.85, 0.43, 0.25], [side * 1.35, 0.85, 3.05]);
      mesh(head, sphere, eye, [0.31, 0.36, 0.2], [side * 1.3, 0.82, 3.26]);
      const brow = mesh(head, sphere, eye, [1, 0.17, 0.25], [side * 1.35, 1.55, 3]);
      brow.rotation.z = side * 0.12;
    }
    mesh(head, sphere, eye, [1, 0.12, 0.15], [0, -1.9, 3.03]);
    // Hair cap and individual swept locks retain a readable rounded silhouette.
    mesh(head, sphere, rubber, [3.65, 1.55, 3.35], [0, 3.25, -0.35]);
    for (let i = 0; i < 5; i++) {
      const lock = mesh(head, sphere, rubber, [0.85, 1.1, 1.7], [-2.4 + i * 1.2, 3.85, 0.7]);
      lock.rotation.x = -0.35;
    }
    function limb(leg: boolean, depth: number) {
      const radius = leg ? 2 : 1.65;
      const upper = mesh(pivot, cylinder, leg ? trousers : suit, [radius, 1, radius]);
      const lower = mesh(pivot, cylinder, leg ? trousers : skin, [radius * 0.82, 1, radius * 0.82]);
      const joint = mesh(pivot, sphere, leg ? trousers : skin, [radius, radius, radius]);
      const shoulder = mesh(pivot, sphere, leg ? trousers : suit, [radius, radius, radius]);
      const end = mesh(pivot, sphere, leg ? rubber : gold, leg ? [2.5, 1.3, 2] : [2.25, 2, 1.9]);
      const cuff = mesh(pivot, sphere, leg ? trim : rubber, leg ? [2.4, 0.25, 2] : [1.5, 1.5, 1.6]);
      return { upper, lower, joint, shoulder, end, cuff, leg, depth };
    }
    const limbs = [limb(false, 2.3), limb(false, -2.3), limb(true, 1.8), limb(true, -1.8)];
    const glove = mesh(pivot, sphere, gold, [2.2, 2.2, 2]);
    function segment(object: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
      const delta = b.clone().sub(a);
      object.position.copy(a).add(b).multiplyScalar(0.5);
      object.scale.y = delta.length(); object.quaternion.setFromUnitVectors(UP, delta.normalize());
    }
    return { root, update(f: RealTimeFighter) {
      const pose = fighterPose(f);
      root.position.set(f.x, f.y, 0);
      root.scale.x = f.facing;
      const hip = sceneJoint(pose.hip), shoulder = sceneJoint(pose.shoulder);
      // The KO roll matches the existing rig's rotation about the pelvis.
      pivot.position.copy(hip);
      pivot.rotation.z = -pose.bodyRotation * Math.PI / 180;
      const local = (point: Point, z = 0) => sceneJoint(point, z).sub(hip);
      torso.position.copy(local(pose.hip).add(local(pose.shoulder)).multiplyScalar(0.5));
      torso.quaternion.setFromUnitVectors(UP, shoulder.clone().sub(hip).normalize());
      torso.scale.y = shoulder.distanceTo(hip) * 0.59;
      hips.position.set(0, -0.4, 0); belt.position.set(0, 1.3, 0); buckle.position.set(0, 1.3, 2.7);
      neck.position.copy(local(pose.shoulder)).add(new THREE.Vector3(0, 2, 0));
      head.position.copy(local(pose.head));
      head.rotation.set(0, Math.PI / 2 - 0.32, -pose.headTilt * Math.PI / 180);
      const poses = [pose.frontArm, pose.backArm, pose.frontLeg, pose.backLeg];
      limbs.forEach((l, i) => {
        const p = poses[i], a = local(p.root, l.depth), b = local(p.joint, l.depth), c = local(p.end, l.depth);
        segment(l.upper, a, b); segment(l.lower, b, c);
        l.joint.position.copy(b); l.shoulder.position.copy(a); l.end.position.copy(c);
        if (l.leg) l.end.position.x += 1;
        l.cuff.position.copy(c).lerp(b, l.leg ? 0 : 0.18);
        if (l.leg) { l.cuff.position.x += 1; l.cuff.position.y -= 0.9; }
        else l.end.quaternion.copy(l.lower.quaternion);
      });
      const hand = local(pose.frontArm.end, 2.3), tip = local(pose.weaponTip, 2.3);
      glove.position.copy(hand).lerp(tip, 0.5);
      glove.scale.y = hand.distanceTo(tip) * 0.5 + 1;
      glove.quaternion.setFromUnitVectors(UP, tip.sub(hand).normalize());
    } };
  }
  const fighters = [createFighter('#247ed2'), createFighter('#c34c4b')];
  const contactMaterial = new THREE.MeshBasicMaterial({ color: '#fff0b3', transparent: true, depthWrite: false });
  materials.add(contactMaterial);
  const contact = mesh(scene, sphere, contactMaterial, [1, 1, 1]);
  contact.castShadow = false; contact.receiveShadow = false; contact.visible = false;
  let eventSerial = -1, contactAge = 1, previousTime: number | undefined;
  return { scene, camera, fighters,
    update(fight: RealTimeFight, aspect: number, reducedMotion: boolean) {
      fight.fighters.forEach((f, i) => fighters[i].update(f));
      if (fight.event && fight.event.serial !== eventSerial) {
        eventSerial = fight.event.serial; contactAge = 0;
        contact.position.set(fight.event.x, -fight.event.y, 4);
        contactMaterial.color.set(fight.event.blocked ? '#8fcbff' : '#fff0b3');
      }
      // Event age comes from the simulation clock so pause/re-render cannot
      // replay a contact. Only a short, small marker; no strobe in reduced mode.
      contactAge += previousTime === undefined ? 0 : Math.min(0.1, Math.abs(fight.timeLeft - previousTime));
      previousTime = fight.timeLeft;
      contact.visible = fight.phase === 'fighting' && !reducedMotion && contactAge < 0.13;
      contact.scale.setScalar(0.6 + contactAge * 13);
      contactMaterial.opacity = Math.max(0, 1 - contactAge / 0.13);
      const framing = fightCamera(fight.fighters, reducedMotion);
      const halfWidth = 50 / framing.zoom;
      camera.left = -halfWidth; camera.right = halfWidth;
      camera.top = halfWidth / aspect; camera.bottom = -halfWidth / aspect;
      camera.position.set(framing.center, 61, 180);
      camera.lookAt(framing.center, 28, 0); camera.updateProjectionMatrix();
    },
    dispose() { geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); key.shadow.dispose(); scene.clear(); },
  };
}
