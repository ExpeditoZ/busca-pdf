import type { Scored } from "./bm25";

/**
 * Reciprocal Rank Fusion: junta dois rankings usando só a posição de cada item.
 * Assim não é preciso comparar notas de escalas diferentes (BM25 x cosseno).
 * Quem aparece bem nas duas listas sobe para o topo.
 *
 * `weights` permite dar mais peso a uma das listas (ex.: o sentido vale mais que
 * uma palavra solta que coincidiu).
 */
export function reciprocalRankFusion(lists: Scored[][], weights: number[] = [], k = 60): Scored[] {
  const scores = new Map<number, number>();
  for (const [li, list] of lists.entries()) {
    const w = weights[li] ?? 1;
    list.forEach((item, rank) => {
      scores.set(item.index, (scores.get(item.index) ?? 0) + w / (k + rank + 1));
    });
  }
  return [...scores.entries()]
    .map(([index, score]) => ({ index, score }))
    .sort((a, b) => b.score - a.score);
}
