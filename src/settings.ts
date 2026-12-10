// Every tuning number, key and colour for Paintball Hero lives in this file.
// No other file may hold these numbers. See docs/SPEC.md sections 3.1, 5.1, 12.1 and 14.
//
// Values marked "James" were set by James in docs/GAME-RULES.md.
// The others are starting values. James can change them after he plays the game.
//
// Units: distances are in steps (1 step = 1 metre), times are in seconds,
// health is in percent, speeds are in steps per second.

/** Team colours (SPEC 3.1). */
export const teamColours = {
  red: '#C0392B',
  blue: '#2F6FD0',
} as const;

/** The rules of one game (SPEC 14). */
export const game = {
  timeLimitSeconds: 60 * 60, // James: 60 minutes
  capturesToWin: 3, // James
  startingPoints: 25, // James
} as const;

/** Points that move between teams (SPEC 8 and 14). All set by James. */
export const points = {
  freeze: 10,
  flagTaken: 15,
  friendlyPaint: 5,
  respawn: 5,
} as const;

/** Health (SPEC 3.3 and 14). */
export const health = {
  full: 100,
  /**
   * Every character, the player and the AI players (James, SPEC 18.4): 50 hits freeze
   * them. It was 10 for the AI players and 2 for the player, until phase 14.
   */
  lostPerPaintballHit: 2,
} as const;

/** The most a character can carry (SPEC 3.4 and 14). All set by James. */
export const load = {
  mostPaintballs: 150, // James: 50, then 3 times more in the play test
  mostGrenades: 3,
  mostBrushes: 3,
} as const;

/** Brushes (SPEC 7.1 and 14). All set by James. */
export const brush = {
  healPercent: 10,
  useSeconds: 5,
} as const;

/** Grenades (SPEC 5.4 and 14). */
export const grenade = {
  fuseSeconds: 0, // James: bursts when it lands (was 3 seconds after, until the play test)
  nearSteps: 3, // James: 0 to 3 steps
  nearLoss: 20, // James: was 35, until phase 13 (SPEC 18.2)
  farSteps: 5, // James: over 3 to 5 steps
  farLoss: 10, // James: was 25, until phase 13 (SPEC 18.2)
  throwDistanceSteps: 15,
  /** A grenade is lobbed: it leaves this many degrees above the aim, up to 60 degrees up. */
  lobDegrees: 25,
  steepestDegrees: 60,
} as const;

/**
 * The paint mortar (James, SPEC 18.13). Each team has one behind its flag. Its splash is
 * twice a grenade's, and uses the same rings as a grenade (nearSteps and so on).
 */
export const mortar = {
  behindPoleSteps: 4, // Starting value: away from No Man's Land,
  southOfPoleSteps: 6, // and this far to the south.
  sizeSteps: 1.2, // The square base plate, solid like an obstacle.
  heightSteps: 1, // How high the tube's mouth is.
  reachSteps: 2, // James: stand this close to use it (question 17).
  loadSeconds: 3, // James (play test, 5 December 2026; it was 10)
  flightSeconds: 3, // James (question 19)
  arcHeightSteps: 25, // How high the shot flies. A starting value.
  nearSteps: 6, // James: 0 to 6 steps,
  nearLoss: 100, // lose 100%, so a close hit freezes (James, play test; it was 30).
  farSteps: 10, // James: over 6 to 10 steps,
  farLoss: 50, // lose 50% (James, play test; it was 15).
  /** The AI fires at a group of this many enemies, this close together (question 24). */
  aiGroupSize: 3,
  aiGroupSteps: 6,
  /** The map (question 25): pixels for each step, and the dots' sizes in steps. */
  mapPixelsPerStep: 6,
  mapDotSteps: 0.9,
  mapPlayerDotSteps: 1.4,
} as const;

/** Givers, the ammo box and the grenade box (SPEC 7.2, 7.3, 14 and 18.3). */
export const givers = {
  waitSeconds: 90, // James: 1.5 minutes
  supportGunnerPaintballs: 90, // James: 30, then 3 times more in the play test
  askDistanceSteps: 3,
  askDoublePressSeconds: 0.4,
  ammoBoxReachSteps: 2,
  grenadeBoxReachSteps: 2, // Starting value (SPEC 15, question 9)
} as const;

/**
 * The game options (SPEC 18.14): how many of each role a team has. Both teams use the
 * same numbers (James, question 27).
 */
export const teamMakeup = {
  /** When the game first opens: 10 a side, as before (James, question 26). */
  starting: {
    squadLeader: 1,
    rifleman: 4,
    subMachineGunner: 0,
    medic: 2,
    supportGunner: 2,
    mortarSoldier: 1,
  },
  fewest: {
    squadLeader: 1,
    rifleman: 1,
    subMachineGunner: 0,
    medic: 0,
    supportGunner: 0,
    mortarSoldier: 0,
  },
  most: {
    squadLeader: 1,
    rifleman: 9,
    subMachineGunner: 9,
    medic: 4,
    supportGunner: 4,
    mortarSoldier: 1,
  },
  /** A team has 2 to 10 characters, so the game stays fast on the iPad (Dad, 18.14). */
  smallestTeam: 2,
  biggestTeam: 10,
  /** The player's role when the game first opens (James, question 28). */
  playerRole: 'rifleman',
  /** "Remember these options" starts ticked (James, question 29). */
  remember: true,
} as const;

/** The start: a grid around the spawn point, rows going back from it (SPEC 18.2). */
export const teamStart = {
  spacingSteps: 2,
  rowsBack: 3,
} as const;

/** The medic healing a frozen teammate (SPEC 6 and 14). */
export const medicHeal = {
  seconds: 3,
  reachSteps: 2,
} as const;

/** Flags (SPEC 9 and 14). */
export const flag = {
  pickUpSeconds: 10, // James
  droppedGoesHomeSeconds: 10, // James
  circleRadiusSteps: 4,
  /** A character picks up a dropped flag when it is this close to their centre. */
  touchReachSteps: 0.8,
} as const;

/** The field (SPEC 4.1 and 14). Area lengths run west to east. */
export const field = {
  lengthSteps: 120,
  widthSteps: 70,
  areaLengthsSteps: {
    farRed: 13,
    redFlag: 22,
    noMansLand: 50,
    blueFlag: 22,
    farBlue: 13,
  },
  fenceHeightSteps: 1,
} as const;

/** The river and the bridge (SPEC 4.2). */
export const river = {
  widthSteps: 5,
  bridgeLengthSteps: 9,
  bridgeWidthSteps: 4,
  bridgeCentreNorthSouthStep: 35,
  bridgeDeckTopSteps: 0.35,
} as const;

/** Rails on the bridge and around tower platforms stand this high above the floor. */
export const railHeightSteps = 1;

/** Flag poles, ammo boxes and spawn points (SPEC 4.3 and 4.4). */
export const base = {
  flagPoleHeightSteps: 3,
  redFlagPole: { x: 24, z: 35 },
  blueFlagPole: { x: 96, z: 35 },
  ammoBoxFromPoleSteps: 5,
  grenadeBoxNorthOfPoleSteps: 5, // James (SPEC 15, question 9)
  normalSpawnBehindPoleSteps: 6,
  spawnMarkRadiusSteps: 2,
} as const;

/** Towers (SPEC 4.5). */
export const tower = {
  sizeSteps: 4,
  platformHeightSteps: 4,
  legThicknessSteps: 0.3,
  ladderWidthSteps: 0.8,
  /** How close to the foot or top of a ladder a character must be to start climbing. */
  ladderReachSteps: 0.8,
} as const;

/** Obstacle sizes in steps (SPEC 4.6). */
export const obstacleSizes = {
  wall: { lengthSteps: 4, thicknessSteps: 0.4, heightSteps: 1 },
  log: { lengthSteps: 3.5, acrossSteps: 0.6 },
  crate: { sizeSteps: 1 },
  barrel: { acrossSteps: 0.6, heightSteps: 0.9 },
  rock: { acrossSteps: 1.5, heightSteps: 1 },
  // Taller than a character (1.8), so a character standing inside is hidden (James).
  bush: { acrossSteps: 2, heightSteps: 2.2 },
} as const;

/** Movement speeds in steps per second (SPEC 3.2). The order was set by James. */
export const speeds = {
  rifleman: 5.0,
  subMachineGunner: 5.0,
  mortarSoldier: 5.0,
  medic: 4.5,
  squadLeader: 4.0,
  supportGunner: 3.5,
} as const;

/** Jumping and climbing (SPEC 4.5, 12.3 and 14). */
export const movement = {
  jumpHeightSteps: 1.3,
  ladderClimbSeconds: 2,
  crouchSpeedFactor: 0.5, // James: half speed while crouching
} as const;

/**
 * How fast things fall, in steps per second per second (SPEC 18.6). The real world's is
 * 9.8. James tried half (4.9) for everything in the phase 14 play test. Jumps were too
 * floaty, he wanted paintballs to drop almost not at all, and grenades as before.
 */
export const gravity = {
  jumpsStepsPerSecondSquared: 6.5, // James: two thirds of 9.8
  paintballsStepsPerSecondSquared: 0.5, // James: almost none
  grenadesStepsPerSecondSquared: 9.8, // James: the same as before phase 14
} as const;

/**
 * The body of every character, for collisions and the first-person camera.
 * These are starting values (SPEC 14).
 */
export const body = {
  radiusSteps: 0.35,
  heightSteps: 1.8,
  eyeHeightSteps: 1.6,
  /** Characters step up onto anything this low without jumping, such as the bridge deck. */
  stepUpSteps: 0.4,
  /**
   * Crouching (James, play test): lower than a crate, rock or brick wall (1 step high), so
   * they give cover. Starting values.
   */
  crouchHeightSteps: 0.95,
  crouchEyeHeightSteps: 0.8,
} as const;

/**
 * How much drawing work the game does (SPEC 14). Tune these only after measuring the frame
 * rate: open the game with ?fps at the end of the address (PLAN phase 5).
 */
export const graphics = {
  /** The detail of the shadows: the shadow map is this many pixels across. */
  shadowMapSizePixels: 4096,
  /** The most screen sharpness (pixel ratio). Infinity means the screen's own. */
  mostPixelRatio: Infinity,
  /** Light graphics on a touch screen, such as the iPad (SPEC 17.3). Starting values. */
  lightShadowMapSizePixels: 1024,
  lightMostPixelRatio: 1.5,
} as const;

/** Touch controls on an iPad (SPEC 17.2). Starting values. */
export const touch = {
  /** How far the view turns for each point a finger drags: the same as the mouse. */
  turnRadiansPerPoint: 0.0025,
  /** How far the thumb drags the move stick from where it touched down, at the most. */
  stickReachPoints: 60,
  /** A drag shorter than this part of the reach does not move, so a resting thumb is still. */
  stickDeadZone: 0.3,
} as const;

/** Playing with no internet (SPEC 17.4). A starting value. */
export const offline = {
  /** If the network has not answered within this time, use the saved copy of the game. */
  networkWaitSeconds: 3,
} as const;

/** The mouse (SPEC 12.1). A starting value: how far the view turns for each pixel. */
export const mouse = {
  turnRadiansPerPixel: 0.0025,
  /** The most the player can look up or down, in degrees. */
  mostLookUpDownDegrees: 85,
} as const;

/** Paintballs in flight (SPEC 5.3 and 14). */
export const paintball = {
  speedStepsPerSecond: 40,
  /** A paintball is gone after this long, or this far outside the field (Dad, 18.12). */
  longestFlightSeconds: 4,
  outsideFieldSteps: 10,
} as const;

/** One gun (SPEC 5.1). */
export interface GunSettings {
  readonly name: string;
  readonly automatic: boolean;
  readonly shotsPerSecond: number;
  readonly spreadDegrees: number;
}

/** The 4 guns (SPEC 5.1). Fire modes set by James. Rates and spread are starting values. */
export const guns = {
  pistol: {
    name: 'Semi-automatic pistol',
    automatic: false,
    shotsPerSecond: 3,
    spreadDegrees: 1.5,
  },
  subMachineGun: { name: 'Sub-machine gun', automatic: true, shotsPerSecond: 8, spreadDegrees: 3 },
  rifle: { name: 'Rifle', automatic: false, shotsPerSecond: 1.5, spreadDegrees: 0.5 },
  machineGun: { name: 'Machine gun', automatic: true, shotsPerSecond: 10, spreadDegrees: 4 },
} as const satisfies Record<string, GunSettings>;

/** Automatic fire: press again within this time and hold (SPEC 5.2). */
export const autoFireDoublePressSeconds = 0.3;

/** AI players (SPEC 11 and 14). */
export const ai = {
  orderCheckSeconds: 5,
  /**
   * A squad leader says Defend when their team is behind by more than this many points
   * (SPEC 11.1 and 18.7). Red: behind at all. Blue attacks more: James, phase 14.
   */
  defendWhenBehindBy: { red: 0, blue: 15 },
  sightDistanceSteps: 25, // James (SPEC 18.5). Was 15 from phase 9, and 40 before that.
  viewDegrees: 120,
  extraSpreadDegrees: 2, // James, play test: was 4, the AI was too easy
  /** Where the AI aims: the chest, this high above the target's feet (Dad, 18.12). */
  aimHeightSteps: 1.2,
  /**
   * An AI player does not shoot while a teammate is this close to the line of the shot,
   * plus the gun's spread (James, SPEC 18.10). A starting value.
   */
  teammateGapSteps: 0.3,
  frozenWaitSeconds: 20,
  /** AI players go for a dropped flag they see this close (SPEC 11.2). */
  droppedFlagNoticeSteps: 10,
  /** Grenades (SPEC 11.3): this many enemies, this close together, this far away. */
  grenadeGroupSize: 3,
  grenadeGroupSteps: 5,
  grenadeNearestSteps: 8,
  grenadeFurthestSteps: 15,
  grenadeWaitSeconds: 20,
  /** Looking after themselves (SPEC 11.5). */
  brushBelowHealth: 50,
  medicWithinSteps: 30,
  ammoBelowPaintballs: 10,
  /** Under Defend, this many soldiers still go for the enemy flag (James, SPEC 18.2). */
  soldiersAttackingOnDefend: 0,
  /** Under Attack, this many medics follow the attackers. The rest stay home (James). */
  medicsFollowingAttackers: 1,
  /** Teammates spread out this far apart across their guard spots, in steps. */
  spreadSteps: 0.5,
  /** How many different guard spots the spread gives, in a row from north to south. */
  spreadSpots: 11,
  /** Each role's spots start this many spots after the role before (SPEC 18.14). */
  spreadSpotsPerRole: 3,
  /** Path finding: the size of each square of the map grid, in steps. A starting value. */
  pathGridSteps: 0.5,
  /** How often an AI player works out its path again, in seconds. A starting value. */
  pathRefreshSeconds: 1.5,
  /** An AI player has reached a spot when it is this close, in steps. A starting value. */
  arriveSteps: 0.6,
  /** Stuck behind someone this long, an AI player steps sideways. A starting value. */
  unstickAfterSeconds: 0.5,
  /**
   * Attacking together (James, play test): attackers meet this far back from their end of
   * the bridge, go when all are this close to it or after this long, and count as back
   * home once the wave is this old. Starting values.
   */
  meetingSpotSteps: 4,
  groupWithinSteps: 6,
  groupWaitSeconds: 15,
  waveCrossSeconds: 5,
  /** AI players crouch behind cover this close for this long after a hit. Starting values. */
  coverWithinSteps: 1.2,
  crouchAfterHitSeconds: 3,
} as const;

/** The victory dance (SPEC 10.5). James chose the dance; these sizes are starting values. */
export const victory = {
  danceCircleSteps: 4, // The red team stands in a ring this far from the flag pole (18.2).
  cameraBackSteps: 9, // The camera looks at the ring from this far away,
  cameraUpSteps: 3.5, // and this high up.
  cameraFlySeconds: 2, // The camera takes this long to fly out of the player's head.
  wavesPerSecond: 2, // How fast the guns wave in the air,
  waveDegrees: 15, // and how far they sway.
  bounceSteps: 0.08, // How high the dancers bounce.
} as const;

/** How characters look when they run and crouch (James, play test). Starting values. */
export const pose = {
  strideSteps: 1.6, // One full swing of the legs for every 1.6 steps run.
  legSwingDegrees: 35, // How far the legs swing forward and back.
  crouchLegScale: 0.12, // Crouching folds the legs down to this part of their length,
  crouchLeanDegrees: 20, // and leans the body forward.
} as const;

/** The actions a player can do with a key (SPEC 12.1). */
export type Action =
  | 'moveForward'
  | 'moveBack'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'shoot'
  | 'throwGrenade'
  | 'useMortar'
  | 'useBrush'
  | 'askGiver'
  | 'pause'
  | 'toggleSound'
  | 'crouch'
  | 'switchOrder';

/**
 * The starting keys (SPEC 12.1). Values are KeyboardEvent.code names.
 * The left mouse button also shoots. Esc also pauses, and cannot be changed.
 * B for "use a brush" is a starting choice: James has not picked this key yet (SPEC 15).
 */
export const defaultKeys: Readonly<Record<Action, string>> = {
  moveForward: 'KeyW',
  moveBack: 'KeyX',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  jump: 'KeyS',
  shoot: 'KeyF',
  throwGrenade: 'KeyG',
  useMortar: 'KeyE', // James (question 17)
  useBrush: 'KeyB',
  askGiver: 'Space',
  pause: 'KeyP',
  toggleSound: 'KeyM',
  crouch: 'KeyC', // James, play test
  switchOrder: 'KeyO', // James (question 28): only when the player is the squad leader
};
