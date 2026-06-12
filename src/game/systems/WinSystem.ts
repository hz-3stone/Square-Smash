import type { Fighter } from '../entities/Fighter';

export interface MatchResult {
  /** null は同時落ちなどによる引き分け */
  winner: Fighter | null;
}

/** 勝敗判定。決着は1回だけ返す */
export class WinSystem {
  private decided = false;

  check(fighters: readonly Fighter[]): MatchResult | null {
    if (this.decided) return null;
    const remaining = fighters.filter((f) => !f.isOut);
    if (remaining.length > 1) return null;
    this.decided = true;
    return { winner: remaining[0] ?? null };
  }
}
