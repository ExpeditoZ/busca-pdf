import type { Scored } from "./bm25";

/** Produto escalar. Como os vetores vêm normalizados, é igual à similaridade de cosseno. */
export function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Busca semântica: compara o vetor da pergunta com o vetor de cada trecho. */
export function searchVectors(query: ArrayLike<number>, vectors: ArrayLike<number>[], maxGap = Infinity): Scored[] {
  const ranked = vectors.map((v, index) => ({ index, score: dot(query, v) })).sort((a, b) => b.score - a.score);
  // Modelos de embedding dão notas parecidas até para textos sem relação.
  // Por isso cortamos o que ficou muito abaixo do melhor resultado.
  const best = ranked[0]?.score ?? 0;
  return ranked.filter((r) => best - r.score <= maxGap);
}
