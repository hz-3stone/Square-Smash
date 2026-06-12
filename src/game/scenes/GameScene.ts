import Phaser from 'phaser';
import { FIGHTER_DEFS, STAGE } from '../config';
import { CpuController } from '../controllers/CpuController';
import { PlayerController } from '../controllers/PlayerController';
import { Fighter } from '../entities/Fighter';
import { CombatSystem } from '../systems/CombatSystem';
import { RespawnSystem } from '../systems/RespawnSystem';
import { WinSystem } from '../systems/WinSystem';
import { GameEvents } from '../types';
import type { ControllerContext, FighterController, HudEntry, MatchOverPayload } from '../types';

interface FighterSlot {
  fighter: Fighter;
  controller: FighterController;
}

const FIXED_FRAME_MS = 1000 / 60;

/**
 * 試合本体のシーン。
 * Phaser にはシーン管理・入力・描画・ループだけを任せ、
 * 物理/戦闘/復活/勝敗は systems と Fighter の自前ロジックで進める。
 */
export class GameScene extends Phaser.Scene {
  private slots: FighterSlot[] = [];
  private combatSystem!: CombatSystem;
  private respawnSystem!: RespawnSystem;
  private winSystem!: WinSystem;
  private matchOver = false;

  constructor() {
    super('GameScene');
  }

  create(): void {
    // restart 時にも create が再実行されるので、状態はすべてここで初期化する
    this.matchOver = false;
    this.combatSystem = new CombatSystem();
    this.respawnSystem = new RespawnSystem();
    this.winSystem = new WinSystem();

    this.createStage();
    this.createFighters();
    this.setupRestartKey();

    if (!this.scene.isActive('UIScene')) {
      this.scene.launch('UIScene');
    }
    this.game.events.emit(GameEvents.MatchReset);
  }

  update(_time: number, delta: number): void {
    // 60fps の1フレームを 1.0 とした倍率。フレームレート変動時も挙動を保つ
    const step = delta / FIXED_FRAME_MS;

    if (!this.matchOver) {
      const ctx: ControllerContext = {
        fighters: this.slots.map((slot) => slot.fighter),
        stage: STAGE,
      };

      for (const { fighter, controller } of this.slots) {
        fighter.update(step, controller.getInput(fighter, ctx));
      }
      this.combatSystem.update(ctx.fighters);
      this.respawnSystem.update(ctx.fighters, step);

      const result = this.winSystem.check(ctx.fighters);
      if (result) {
        this.matchOver = true;
        const payload: MatchOverPayload = {
          winnerName: result.winner?.def.name ?? null,
          winnerColor: result.winner?.def.color ?? 0xffffff,
        };
        this.game.events.emit(GameEvents.MatchOver, payload);
      }
    }

    this.game.events.emit(GameEvents.HudUpdate, this.buildHud());
  }

  private createStage(): void {
    this.add.rectangle(
      STAGE.x + STAGE.w / 2,
      STAGE.y + STAGE.h / 2,
      STAGE.w,
      STAGE.h,
      0x777777,
    );
  }

  private createFighters(): void {
    this.slots = FIGHTER_DEFS.map((def) => {
      const fighter = new Fighter(this, def);
      const controller: FighterController = def.isCpu
        ? new CpuController()
        : new PlayerController(this);
      return { fighter, controller };
    });
  }

  private setupRestartKey(): void {
    this.input.keyboard?.on('keydown-R', () => {
      this.scene.restart();
    });
  }

  private buildHud(): HudEntry[] {
    return this.slots.map(({ fighter }) => ({
      name: fighter.def.name,
      color: fighter.def.color,
      damagePercent: Math.round(fighter.damagePercent),
      stocks: fighter.stocks,
      isOut: fighter.isOut,
      respawnSeconds:
        !fighter.isOut && !fighter.isAlive ? Math.ceil(fighter.respawnTimer / 60) : null,
    }));
  }
}
