// The grass, the mowing stripes, the far area tints and the dashed border lines
// (SPEC 4.1).

import * as THREE from 'three';
import { field } from '../settings';
import { areaBorders } from './layout';
import { groundMark, markHeight } from '../draw/meshes';
import { palette } from '../draw/palette';

const stripeWidth = 7.5;
const dashLength = 1.5;
const dashGap = 1;
const lineWidth = 0.15;
const tintOpacity = 0.18;

export function buildGround(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'ground';
  const { lengthSteps: length, widthSteps: width } = field;
  const middleZ = width / 2;

  groundMark(group, new THREE.PlaneGeometry(length, width), palette.grass, length / 2, middleZ, 0);

  // Lighter stripes every second strip, like a mowed field.
  const stripe = new THREE.PlaneGeometry(stripeWidth, width);
  for (let x = 0; x < length; x += stripeWidth * 2) {
    groundMark(group, stripe, palette.grassStripe, x + stripeWidth / 2, middleZ, markHeight.stripe);
  }

  // Tints for the far areas.
  const tint = new THREE.PlaneGeometry(areaBorders.farRedEnd, width);
  const look = { opacity: tintOpacity };
  groundMark(
    group,
    tint,
    palette.farRedTint,
    areaBorders.farRedEnd / 2,
    middleZ,
    markHeight.tint,
    look,
  );
  const blueX = (areaBorders.blueFlagEnd + length) / 2;
  groundMark(group, tint, palette.farBlueTint, blueX, middleZ, markHeight.tint, look);

  // Dashed white lines between the areas.
  const dash = new THREE.PlaneGeometry(lineWidth, dashLength);
  const borders = [
    areaBorders.farRedEnd,
    areaBorders.redFlagEnd,
    areaBorders.noMansLandEnd,
    areaBorders.blueFlagEnd,
  ];
  for (const x of borders) {
    for (let z = dashLength / 2; z < width; z += dashLength + dashGap) {
      groundMark(group, dash, palette.borderLine, x, z, markHeight.line);
    }
  }
  return group;
}
