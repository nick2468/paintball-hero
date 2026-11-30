// The colours used to draw the field. This is the one home for these colours.
// Team colours come from src/settings.ts.

import { teamColours } from '../settings';

export const palette = {
  sky: '#9fd4f2',
  grass: '#6aa84c',
  grassStripe: '#74b356',
  roughGrass: '#4a8233',
  farRedTint: '#e24b4a',
  farBlueTint: '#378add',
  borderLine: '#ffffff',
  spawnMark: '#ffffff',
  water: '#3a80bf',
  sand: '#cdb680',
  wood: '#a8743f',
  woodDark: '#6e4824',
  woodLight: '#c9a06e',
  brick: '#ae4f34',
  mortar: '#e0c6b2',
  log: '#7a522e',
  crate: '#bf8450',
  crateEdge: '#80542c',
  barrel: '#4a78a8',
  barrelRim: '#2a4c72',
  rock: '#8e8c86',
  bush: '#2b7034',
  bushLight: '#3e8a3a',
  treeTrunk: '#5a3e26',
  treeLeaves: '#2f6b2e',
  treeLeavesLight: '#3e8a3a',
  flagPole: '#c9c9c4',
  ammoBox: '#4a6b3a',
  ammoBoxLid: '#5e8a4a',
  fence: '#8a6a44',
  red: teamColours.red,
  blue: teamColours.blue,
} as const;
