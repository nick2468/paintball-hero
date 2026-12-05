// A character model, built from simple shapes (SPEC 13.1). Use
// docs/mockups/characters.svg as the guide. Every character wears goggles, a padded vest
// with pockets, knee pads and boots, in their team colour. Each role adds its own look:
// - squad leader: cap and a radio on the vest
// - soldiers (riflemen, sub-machine gunners, the mortar soldier): helmet
// - medic: white helmet with a red cross, and a white medic bag
// - support gunner: wide hat, a belt of paintballs, and a wider build
//
// A model faces forward along -z, with its feet at y = 0. Its height is the body height.
// The legs swing at the hips, so a character can run and crouch (src/characters/pose.ts).

import * as THREE from 'three';
import { body } from '../settings';
import { joinPartsOf } from '../draw/merge';
import { limb, shade, solid } from '../draw/meshes';
import { palette } from '../draw/palette';
import { buildGun, type GunModel } from './guns';
import type { Character, Role } from './roster';

/** Heights of body parts, as parts of the full body height. */
const parts = {
  boot: 0.07,
  knee: 0.25,
  hip: 0.47,
  shoulder: 0.78,
  chin: 0.8,
  head: 0.87,
  goggles: 0.88,
} as const;

/** How wide each role's body is, in steps. The support gunner is wider (SPEC 13.1). */
const torsoWidth: Readonly<Record<Role, number>> = {
  squadLeader: 0.42,
  rifleman: 0.42,
  subMachineGunner: 0.42,
  medic: 0.42,
  supportGunner: 0.52,
  mortarSoldier: 0.42,
};

const headRadius = 0.13;
const legWidth = 0.15;
const torsoDepth = 0.24;
const armThickness = 0.11;
/** Where the hands hold the gun, in front of the chest. */
const handsAt: THREE.Vector3Tuple = [0.08, 1.2, -0.38];

export interface CharacterModel {
  readonly object: THREE.Group;
  readonly gun: GunModel;
  /** The arms and the gun, which turn together at the shoulders (for the victory dance). */
  readonly arms: THREE.Group;
  /** Everything above the hips: it lowers and leans forward to crouch. */
  readonly upper: THREE.Group;
  /** The left and right legs, which swing at the hips to run. */
  readonly legs: readonly THREE.Group[];
}

/** The height of the hips, where the legs turn. */
export const hipY = parts.hip * body.heightSteps;

/** The height of the shoulders, where the arms turn. */
const shoulderY = parts.shoulder * body.heightSteps - 0.06;

/** The 2 legs, each in a group whose middle is at the hip, so it can swing there. */
function buildLegs(team: string): THREE.Group[] {
  const h = body.heightSteps;
  const legHeight = (parts.hip - parts.boot) * h;
  return [-1, 1].map((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.1, hipY, 0);
    solid(leg, new THREE.BoxGeometry(0.14, parts.boot * h, 0.26), palette.bootsAndGloves, [
      0,
      (parts.boot * h) / 2 - hipY,
      -0.03,
    ]);
    solid(leg, new THREE.BoxGeometry(legWidth, legHeight, 0.17), palette.pants, [
      0,
      parts.boot * h + legHeight / 2 - hipY,
      0,
    ]);
    solid(leg, new THREE.BoxGeometry(0.16, 0.12, 0.06), shade(team, 0.55), [
      0,
      parts.knee * h - hipY,
      -0.09,
    ]);
    return leg;
  });
}

function buildTorso(group: THREE.Group, team: string, role: Role): void {
  const h = body.heightSteps;
  const width = torsoWidth[role];
  const torsoHeight = (parts.shoulder - parts.hip) * h;
  const midY = parts.hip * h + torsoHeight / 2;
  solid(group, new THREE.BoxGeometry(width, torsoHeight, torsoDepth), team, [0, midY, 0]);
  // Padded vest with 2 pockets on the front.
  solid(
    group,
    new THREE.BoxGeometry(width * 0.9, torsoHeight * 0.8, torsoDepth + 0.03),
    palette.vest,
    [0, midY, 0],
  );
  const pocket = new THREE.BoxGeometry(width * 0.3, 0.1, 0.03);
  for (const side of [-1, 1]) {
    solid(group, pocket, palette.vestPocket, [
      side * width * 0.22,
      midY - 0.06,
      -torsoDepth / 2 - 0.02,
    ]);
  }
  // Belt.
  solid(
    group,
    new THREE.BoxGeometry(width + 0.02, 0.06, torsoDepth + 0.02),
    palette.bootsAndGloves,
    [0, parts.hip * h, 0],
  );
}

/** Arms reach forward to the gun. */
/** The arms, in a group whose middle is between the shoulders, so it can turn there. */
function buildArms(team: string, role: Role): THREE.Group {
  const arms = new THREE.Group();
  arms.position.y = shoulderY;
  const width = torsoWidth[role];
  const [handX, handY, handZ] = handsAt;
  for (const side of [-1, 1]) {
    const from = new THREE.Vector3(side * (width / 2 + armThickness / 2), 0, 0);
    const to = new THREE.Vector3(
      handX + side * 0.06,
      handY - 0.04 - shoulderY,
      handZ + (side < 0 ? 0.12 : 0),
    );
    limb(arms, from, to, armThickness, team, { radius: 0.055, colour: palette.bootsAndGloves });
  }
  return arms;
}

function buildHead(group: THREE.Group): void {
  const h = body.heightSteps;
  solid(group, new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), palette.skin, [
    0,
    parts.chin * h,
    0,
  ]);
  solid(group, new THREE.SphereGeometry(headRadius, 16, 12), palette.skin, [0, parts.head * h, 0]);
  const gogglesY = parts.goggles * h;
  solid(group, new THREE.BoxGeometry(0.26, 0.075, 0.07), palette.gogglesFrame, [0, gogglesY, -0.1]);
  solid(group, new THREE.BoxGeometry(0.21, 0.05, 0.02), palette.gogglesLens, [0, gogglesY, -0.14]);
}

/** A rounded cap that sits on the head. */
function headCover(group: THREE.Group, colour: string, radius: number): void {
  const top = new THREE.SphereGeometry(radius, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  solid(group, top, colour, [0, parts.head * body.heightSteps + 0.02, 0]);
}

/** A red cross, made of 2 bars. */
function redCross(group: THREE.Group, at: THREE.Vector3Tuple, size: number): void {
  solid(group, new THREE.BoxGeometry(size * 0.3, size, 0.015), palette.medicCross, at);
  solid(group, new THREE.BoxGeometry(size, size * 0.3, 0.015), palette.medicCross, at);
}

function buildRoleLook(group: THREE.Group, team: string, role: Role): void {
  const h = body.heightSteps;
  const headY = parts.head * h;
  const chestY = (parts.shoulder - 0.07) * h;
  switch (role) {
    case 'squadLeader': {
      headCover(group, shade(team, 0.7), headRadius + 0.01);
      const brim = solid(
        group,
        new THREE.CylinderGeometry(0.1, 0.1, 0.015, 16),
        shade(team, 0.55),
        [0, headY + 0.03, -0.12],
      );
      brim.scale.set(1, 1, 0.8);
      solid(group, new THREE.BoxGeometry(0.06, 0.1, 0.04), palette.radio, [0.1, chestY, -0.15]);
      solid(group, new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), palette.radio, [
        0.12,
        chestY + 0.11,
        -0.15,
      ]);
      break;
    }
    case 'rifleman':
    case 'subMachineGunner':
    case 'mortarSoldier':
      headCover(group, shade(team, 0.7), headRadius + 0.03);
      solid(
        group,
        new THREE.CylinderGeometry(headRadius + 0.04, headRadius + 0.04, 0.02, 18),
        shade(team, 0.55),
        [0, headY + 0.02, 0],
      );
      break;
    case 'medic': {
      headCover(group, palette.medicWhite, headRadius + 0.03);
      redCross(group, [0, headY + 0.08, -0.15], 0.07);
      solid(group, new THREE.BoxGeometry(0.16, 0.14, 0.1), palette.medicWhite, [
        0.27,
        parts.hip * h,
        0.02,
      ]);
      redCross(group, [0.27, parts.hip * h, -0.04], 0.08);
      break;
    }
    case 'supportGunner': {
      headCover(group, shade(team, 0.7), headRadius + 0.02);
      solid(group, new THREE.CylinderGeometry(0.27, 0.27, 0.02, 20), shade(team, 0.55), [
        0,
        headY + 0.03,
        0,
      ]);
      // A belt of paintballs across the chest.
      const belt = solid(group, new THREE.BoxGeometry(0.06, 0.45, 0.02), palette.bootsAndGloves, [
        0,
        chestY - 0.08,
        -torsoDepth / 2 - 0.03,
      ]);
      belt.rotation.z = 0.7;
      for (let i = -2; i <= 2; i++) {
        solid(group, new THREE.SphereGeometry(0.022, 8, 6), team, [
          i * 0.06,
          chestY - 0.08 - i * 0.05,
          -torsoDepth / 2 - 0.05,
        ]);
      }
      break;
    }
  }
}

export function buildCharacter(c: Character): CharacterModel {
  const team = palette[c.team];
  const group = new THREE.Group();
  group.name = c.id;
  const legs = buildLegs(team);
  group.add(...legs);
  const upper = new THREE.Group();
  group.add(upper);
  buildTorso(upper, team, c.role);
  const arms = buildArms(team, c.role);
  upper.add(arms);
  buildHead(upper);
  buildRoleLook(upper, team, c.role);

  const gun = buildGun(c.gun, team);
  gun.object.position.set(handsAt[0], handsAt[1] - shoulderY, handsAt[2]);
  gun.setPaintballs(c.load.paintballs);
  arms.add(gun.object);
  // Each part that moves on its own becomes a few big shapes, which draw faster (18.1).
  for (const part of [...legs, upper, arms, gun.object]) joinPartsOf(part);
  return { object: group, gun, arms, upper, legs };
}
