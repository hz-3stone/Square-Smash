import type { AttackDef, FighterDef, Rect } from './types';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

/** 60fps の1フレームを 1.0 とするフレーム基準の物理パラメータ */
export const PHYSICS = {
  gravity: 0.5,
  moveAccel: 0.9,
  maxRunSpeed: 4.5,
  groundFriction: 0.85,
  airFriction: 0.98,
  jumpVelocity: -11,
  maxJumps: 2,
} as const;

export const BASIC_ATTACK: AttackDef = {
  name: 'jab',
  damage: 8,
  reach: 30,
  activeFrames: 8,
  cooldownFrames: 28,
  baseKnockback: 3,
  knockbackPerPercent: 0.13,
  launchUpRatio: 0.8,
};

export const COMBAT = {
  hitstunBase: 10,
  hitstunPerPercent: 0.25,
  hitstunMax: 45,
  hitstopFrames: 6,
} as const;

export const RULES = {
  stocks: 3,
  respawnDelayFrames: 120,
  spawnInvincibleFrames: 90,
} as const;

export const STAGE: Rect = { x: 180, y: 420, w: 600, h: 24 };

/** この線を越えたら死亡 */
export const BLAST_ZONE = {
  left: -120,
  right: GAME_WIDTH + 120,
  top: -220,
  bottom: GAME_HEIGHT + 120,
} as const;

export const FIGHTER_SIZE = { w: 36, h: 36 } as const;

export const FIGHTER_DEFS: readonly FighterDef[] = [
  { name: 'P1', color: 0x4aaaff, spawnX: 260, facingRight: true, isCpu: false },
  { name: 'CPU1', color: 0xff5555, spawnX: 700, facingRight: false, isCpu: true },
  { name: 'CPU2', color: 0x55cc55, spawnX: 400, facingRight: true, isCpu: true },
  { name: 'CPU3', color: 0xffcc44, spawnX: 560, facingRight: false, isCpu: true },
];

export const CPU = {
  approachStopDistance: 42,
  attackRangeX: 64,
  attackRangeY: 50,
  jumpChasePerFrame: 0.04,
} as const;
