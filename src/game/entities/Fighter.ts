import Phaser from 'phaser';
import { BASIC_ATTACK, COMBAT, FIGHTER_SIZE, PHYSICS, RULES, STAGE } from '../config';
import type { AttackDef, FighterDef, InputState, Rect } from '../types';
import { clamp } from '../utils';

/**
 * 1人分のキャラクター。
 * 物理・ダメージ%・吹っ飛び・タイマー類のコアロジックは Phaser に頼らず自前で持ち、
 * Phaser の Container は「描画とシーンへの所属」のためだけに使う。
 * 座標 (x, y) はキャラ中心。
 */
export class Fighter extends Phaser.GameObjects.Container {
  readonly def: FighterDef;
  readonly bodyW = FIGHTER_SIZE.w;
  readonly bodyH = FIGHTER_SIZE.h;

  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  onGround = false;
  jumpsLeft: number = PHYSICS.maxJumps;

  damagePercent = 0;
  stocks: number = RULES.stocks;
  isAlive = true;
  isOut = false;
  respawnTimer = 0;

  currentAttack: AttackDef | null = null;
  attackTimer = 0;
  attackCooldown = 0;
  /** 1回の攻撃で同じ相手に多段ヒットしないための記録 */
  readonly hitVictims = new Set<Fighter>();

  hitstun = 0;
  hitstop = 0;
  invincible = 0;

  private prevJumpHeld = false;
  private readonly eye: Phaser.GameObjects.Rectangle;
  private readonly attackFlash: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, def: FighterDef) {
    super(scene, def.spawnX, STAGE.y - FIGHTER_SIZE.h / 2);
    this.def = def;

    const body = scene.add.rectangle(0, 0, this.bodyW, this.bodyH, def.color);
    this.eye = scene.add.rectangle(0, -this.bodyH / 2 + 12, 8, 8, 0xffffff);
    this.attackFlash = scene.add.rectangle(0, 2, BASIC_ATTACK.reach, this.bodyH - 8, 0xffffff, 0.6);
    this.attackFlash.setVisible(false);
    this.add([body, this.eye, this.attackFlash]);
    scene.add.existing(this);

    this.spawnAt(def.spawnX);
    this.facing = def.facingRight ? 1 : -1;
  }

  /** 残機はそのままに、戦闘状態をリセットして再出撃させる */
  spawnAt(x: number): void {
    this.setPosition(x, STAGE.y - this.bodyH / 2);
    this.vx = 0;
    this.vy = 0;
    this.damagePercent = 0;
    this.isAlive = true;
    this.onGround = true;
    this.jumpsLeft = PHYSICS.maxJumps;
    this.hitstun = 0;
    this.hitstop = 0;
    this.currentAttack = null;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.invincible = RULES.spawnInvincibleFrames;
    this.hitVictims.clear();
    this.setVisible(true);
    this.setAlpha(1);
  }

  /** step は 60fps の1フレームを 1.0 とした経過時間倍率 */
  update(step: number, input: InputState): void {
    if (!this.isAlive || this.isOut) return;

    // ヒットストップ中は物理もタイマーも完全停止(攻撃の手応え演出)
    if (this.hitstop > 0) {
      this.hitstop -= step;
      return;
    }

    this.tickTimers(step);

    if (this.hitstun > 0) {
      this.hitstun -= step;
    } else {
      this.applyControl(input, step);
    }
    this.prevJumpHeld = input.jump;

    this.applyPhysics(step);
    this.updateVisuals();
  }

  getHurtbox(): Rect {
    return {
      x: this.x - this.bodyW / 2,
      y: this.y - this.bodyH / 2,
      w: this.bodyW,
      h: this.bodyH,
    };
  }

  /** 攻撃が出ていなければ null */
  getAttackHitbox(): Rect | null {
    const attack = this.currentAttack;
    if (!attack || this.attackTimer <= 0 || !this.isAlive) return null;
    const left = this.facing > 0 ? this.x + this.bodyW / 2 : this.x - this.bodyW / 2 - attack.reach;
    return {
      x: left,
      y: this.y - this.bodyH / 2 + 4,
      w: attack.reach,
      h: this.bodyH - 8,
    };
  }

  takeHit(attack: AttackDef, dir: 1 | -1): void {
    this.damagePercent += attack.damage;
    // ダメージ%が高いほど吹っ飛びが強くなる
    const knockback = attack.baseKnockback + this.damagePercent * attack.knockbackPerPercent;
    this.vx = dir * knockback;
    this.vy = -knockback * attack.launchUpRatio;
    this.hitstun = Math.min(
      COMBAT.hitstunMax,
      COMBAT.hitstunBase + this.damagePercent * COMBAT.hitstunPerPercent,
    );
    this.hitstop = COMBAT.hitstopFrames;
    this.onGround = false;
  }

  /** 場外死亡時の処理。復活待ちに入るか、残機0で脱落する */
  loseStock(): void {
    this.stocks -= 1;
    this.isAlive = false;
    this.vx = 0;
    this.vy = 0;
    this.setVisible(false);
    if (this.stocks <= 0) {
      this.isOut = true;
    } else {
      this.respawnTimer = RULES.respawnDelayFrames;
    }
  }

  private tickTimers(step: number): void {
    if (this.attackTimer > 0) {
      this.attackTimer -= step;
      if (this.attackTimer <= 0) this.currentAttack = null;
    }
    if (this.attackCooldown > 0) this.attackCooldown -= step;
    if (this.invincible > 0) this.invincible -= step;
  }

  private applyControl(input: InputState, step: number): void {
    if (input.left) {
      this.vx -= PHYSICS.moveAccel * step;
      this.facing = -1;
    }
    if (input.right) {
      this.vx += PHYSICS.moveAccel * step;
      this.facing = 1;
    }
    if (!input.left && !input.right) {
      const friction = this.onGround ? PHYSICS.groundFriction : PHYSICS.airFriction;
      this.vx *= Math.pow(friction, step);
    }
    this.vx = clamp(this.vx, -PHYSICS.maxRunSpeed, PHYSICS.maxRunSpeed);

    // ジャンプは押した瞬間のみ反応(二段ジャンプ対応)
    if (input.jump && !this.prevJumpHeld && this.jumpsLeft > 0) {
      this.vy = PHYSICS.jumpVelocity;
      this.jumpsLeft -= 1;
      this.onGround = false;
    }

    if (input.attack && this.attackCooldown <= 0) {
      this.startAttack(BASIC_ATTACK);
    }
  }

  private startAttack(attack: AttackDef): void {
    this.currentAttack = attack;
    this.attackTimer = attack.activeFrames;
    this.attackCooldown = attack.cooldownFrames;
    this.hitVictims.clear();
  }

  private applyPhysics(step: number): void {
    this.vy += PHYSICS.gravity * step;
    const prevBottom = this.y + this.bodyH / 2;
    this.x += this.vx * step;
    this.y += this.vy * step;

    // ステージは上からのみ着地できるすり抜け床
    this.onGround = false;
    const bottom = this.y + this.bodyH / 2;
    const overlapsX =
      this.x + this.bodyW / 2 > STAGE.x && this.x - this.bodyW / 2 < STAGE.x + STAGE.w;
    if (this.vy >= 0 && prevBottom <= STAGE.y + 1 && bottom >= STAGE.y && overlapsX) {
      this.y = STAGE.y - this.bodyH / 2;
      this.vy = 0;
      this.onGround = true;
      this.jumpsLeft = PHYSICS.maxJumps;
    }
  }

  private updateVisuals(): void {
    this.eye.x = this.facing * (this.bodyW / 2 - 8);

    const attack = this.currentAttack;
    this.attackFlash.setVisible(attack !== null);
    if (attack) {
      this.attackFlash.setSize(attack.reach, this.bodyH - 8);
      this.attackFlash.x = this.facing * (this.bodyW / 2 + attack.reach / 2);
    }

    // 無敵中は点滅させる
    const blinking = this.invincible > 0 && Math.floor(this.invincible / 4) % 2 === 0;
    this.setAlpha(blinking ? 0.25 : 1);
  }
}
