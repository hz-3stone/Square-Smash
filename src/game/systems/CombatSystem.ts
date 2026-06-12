import { COMBAT } from '../config';
import type { Fighter } from '../entities/Fighter';
import { rectsOverlap } from '../utils';

/** 攻撃判定とヒット処理。Phaser の物理に頼らず矩形同士で自前判定する */
export class CombatSystem {
  update(fighters: readonly Fighter[]): void {
    for (const attacker of fighters) {
      const attack = attacker.currentAttack;
      const hitbox = attacker.getAttackHitbox();
      if (!attack || !hitbox) continue;

      for (const target of fighters) {
        if (target === attacker || !target.isAlive || target.isOut) continue;
        if (target.invincible > 0 || attacker.hitVictims.has(target)) continue;
        if (!rectsOverlap(hitbox, target.getHurtbox())) continue;

        attacker.hitVictims.add(target);
        const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
        target.takeHit(attack, dir);
        // 攻撃側にもヒットストップをかけて手応えを出す
        attacker.hitstop = COMBAT.hitstopFrames;
      }
    }
  }
}
