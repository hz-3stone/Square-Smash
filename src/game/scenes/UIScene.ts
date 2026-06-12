import Phaser from 'phaser';
import { FIGHTER_DEFS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { GameEvents } from '../types';
import type { HudEntry, MatchOverPayload } from '../types';
import { colorToCss } from '../utils';

/**
 * HUD と勝敗表示のシーン。GameScene の上に重ねて常駐し、
 * game.events 経由のイベントだけを見て描画を更新する。
 */
export class UIScene extends Phaser.Scene {
  private hudTexts: Phaser.GameObjects.Text[] = [];
  private overlay!: Phaser.GameObjects.Rectangle;
  private winnerText!: Phaser.GameObjects.Text;
  private restartText!: Phaser.GameObjects.Text;

  constructor() {
    super('UIScene');
  }

  create(): void {
    const slotWidth = GAME_WIDTH / FIGHTER_DEFS.length;
    this.hudTexts = FIGHTER_DEFS.map((def, index) =>
      this.add.text(index * slotWidth + 20, GAME_HEIGHT - 52, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: colorToCss(def.color),
      }),
    );

    this.overlay = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6)
      .setVisible(false);
    this.winnerText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16, '', {
        fontFamily: 'monospace',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.restartText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 32, 'R でリスタート', {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setVisible(false);

    const events = this.game.events;
    events.on(GameEvents.HudUpdate, this.onHudUpdate, this);
    events.on(GameEvents.MatchOver, this.onMatchOver, this);
    events.on(GameEvents.MatchReset, this.onMatchReset, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(GameEvents.HudUpdate, this.onHudUpdate, this);
      events.off(GameEvents.MatchOver, this.onMatchOver, this);
      events.off(GameEvents.MatchReset, this.onMatchReset, this);
    });
  }

  private onHudUpdate(entries: HudEntry[]): void {
    entries.forEach((entry, index) => {
      const text = this.hudTexts[index];
      if (!text) return;

      if (entry.isOut) {
        text.setColor('#666666');
        text.setText(`${entry.name}  OUT`);
        return;
      }

      text.setColor(colorToCss(entry.color));
      const stocksLine = '■'.repeat(entry.stocks);
      const respawnNote =
        entry.respawnSeconds !== null ? `  復活まで ${entry.respawnSeconds}` : '';
      text.setText(`${entry.name}  ${entry.damagePercent}%\n${stocksLine}${respawnNote}`);
    });
  }

  private onMatchOver(payload: MatchOverPayload): void {
    this.overlay.setVisible(true);
    this.winnerText.setVisible(true);
    this.restartText.setVisible(true);
    if (payload.winnerName !== null) {
      this.winnerText.setText(`${payload.winnerName} の勝ち！`);
      this.winnerText.setColor(colorToCss(payload.winnerColor));
    } else {
      this.winnerText.setText('引き分け');
      this.winnerText.setColor('#ffffff');
    }
  }

  private onMatchReset(): void {
    this.overlay.setVisible(false);
    this.winnerText.setVisible(false);
    this.restartText.setVisible(false);
  }
}
