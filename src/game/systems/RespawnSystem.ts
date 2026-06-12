import { BLAST_ZONE } from '../config';
import type { Fighter } from '../entities/Fighter';

/** 場外死亡の検出と、待ち時間経過後の復活処理 */
export class RespawnSystem {
  update(fighters: readonly Fighter[], step: number): void {
    for (const fighter of fighters) {
      if (fighter.isOut) continue;

      if (!fighter.isAlive) {
        fighter.respawnTimer -= step;
        if (fighter.respawnTimer <= 0) {
          fighter.spawnAt(fighter.def.spawnX);
        }
        continue;
      }

      if (this.isOutsideBlastZone(fighter)) {
        fighter.loseStock();
      }
    }
  }

  private isOutsideBlastZone(fighter: Fighter): boolean {
    return (
      fighter.x < BLAST_ZONE.left ||
      fighter.x > BLAST_ZONE.right ||
      fighter.y < BLAST_ZONE.top ||
      fighter.y > BLAST_ZONE.bottom
    );
  }
}
