import { tokenize } from "./text";

/**
 * BM25: o algoritmo clássico de busca por palavra-chave (o mesmo princípio de
 * Elasticsearch e Lucene). Funciona na hora, sem modelo de IA, e é ótimo para
 * termos exatos como nomes, siglas e números de artigo.
 */
export interface Bm25Index {
  docs: Map<string, number>[]; // frequência de cada termo em cada trecho
  lengths: number[];
  avgLength: number;
  df: Map<string, number>; // em quantos trechos cada termo aparece
}

export function buildBm25(texts: string[]): Bm25Index {
  const docs: Map<string, number>[] = [];
  const lengths: number[] = [];
  const df = new Map<string, number>();
  for (const text of texts) {
    const tf = new Map<string, number>();
    const tokens = tokenize(text);
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    docs.push(tf);
    lengths.push(tokens.length);
  }
  const avgLength = lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.length);
  return { docs, lengths, avgLength, df };
}

export interface Scored {
  index: number;
  score: number;
}

export function searchBm25(idx: Bm25Index, query: string, k1 = 1.4, b = 0.75): Scored[] {
  const terms = [...new Set(tokenize(query))];
  const N = idx.docs.length;
  const results: Scored[] = [];
  idx.docs.forEach((tf, i) => {
    let score = 0;
    for (const term of terms) {
      const f = tf.get(term);
      if (!f) continue;
      const n = idx.df.get(term) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * idx.lengths[i]) / idx.avgLength));
    }
    if (score > 0) results.push({ index: i, score });
  });
  return results.sort((a, b2) => b2.score - a.score);
}
