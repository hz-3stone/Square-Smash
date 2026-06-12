import type { Fighter } from './entities/Fighter';

/** 1フレーム分の入力スナップショット。人間もCPUも同じ形式で扱う */
export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 攻撃1種類分の定義。種類を増やすときはこのデータを足すだけでよい */
export interface AttackDef {
  name: string;
  damage: number;
  reach: number;
  activeFrames: number;
  cooldownFrames: number;
  baseKnockback: number;
  knockbackPerPercent: number;
  launchUpRatio: number;
}

export interface FighterDef {
  name: string;
  color: number;
  spawnX: number;
  facingRight: boolean;
  isCpu: boolean;
}

export interface ControllerContext {
  fighters: readonly Fighter[];
  stage: Rect;
}

/** 人間・CPU共通のコントローラインターフェース */
export interface FighterController {
  getInput(self: Fighter, ctx: ControllerContext): InputState;
}

export interface HudEntry {
  name: string;
  color: number;
  damagePercent: number;
  stocks: number;
  isOut: boolean;
  /** 復活待ち中のみ秒数が入る。生存中・脱落時は null */
  respawnSeconds: number | null;
}

export interface MatchOverPayload {
  /** null は同時落ちなどによる引き分け */
  winnerName: string | null;
  winnerColor: number;
}

/** GameScene → UIScene 間で使うイベント名 */
export const GameEvents = {
  HudUpdate: 'square-smash:hud-update',
  MatchOver: 'square-smash:match-over',
  MatchReset: 'square-smash:match-reset',
} as const;
