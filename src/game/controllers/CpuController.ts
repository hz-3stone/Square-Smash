import { CPU } from '../config';
import type { Fighter } from '../entities/Fighter';
import type { ControllerContext, FighterController, InputState } from '../types';
import { emptyInput } from '../utils';

/**
 * 最も近い敵に近づいて殴るだけの簡易AI。
 * 場外やステージ下に出たら中央へ向かって復帰を試みる。
 */
export class CpuController implements FighterController {
  getInput(self: Fighter, ctx: ControllerContext): InputState {
    const input = emptyInput();
    const { stage } = ctx;

    const overStage =
      self.x + self.bodyW / 2 > stage.x && self.x - self.bodyW / 2 < stage.x + stage.w;
    const belowStage = self.y - self.bodyH / 2 > stage.y;
    if (!overStage || belowStage) {
      this.recover(self, ctx, input);
      return input;
    }

    const target = this.findNearestEnemy(self, ctx.fighters);
    if (!target) return input;

    const dx = target.x - self.x;
    const dy = target.y - self.y;

    if (Math.abs(dx) > CPU.approachStopDistance) {
      if (dx > 0) input.right = true;
      else input.left = true;
    }
    // 敵が上にいるときはたまにジャンプで追う
    if (dy < -CPU.attackRangeY && self.onGround && Math.random() < CPU.jumpChasePerFrame) {
      input.jump = true;
    }
    if (
      Math.abs(dx) < CPU.attackRangeX &&
      Math.abs(dy) < CPU.attackRangeY &&
      self.attackCooldown <= 0
    ) {
      input.attack = true;
    }
    return input;
  }

  private recover(self: Fighter, ctx: ControllerContext, input: InputState): void {
    const centerX = ctx.stage.x + ctx.stage.w / 2;
    if (self.x < centerX) input.right = true;
    else input.left = true;
    // 落下に転じたらジャンプで高度を稼ぐ(キー解放→再押下で二段ジャンプも使われる)
    if (self.vy > 1 && self.jumpsLeft > 0) input.jump = true;
  }

  private findNearestEnemy(self: Fighter, fighters: readonly Fighter[]): Fighter | null {
    let nearest: Fighter | null = null;
    let best = Infinity;
    for (const other of fighters) {
      if (other === self || !other.isAlive || other.isOut) continue;
      const distance = Math.abs(other.x - self.x) + Math.abs(other.y - self.y);
      if (distance < best) {
        best = distance;
        nearest = other;
      }
    }
    return nearest;
  }
}
