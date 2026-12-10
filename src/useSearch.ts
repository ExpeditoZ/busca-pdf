import { useMemo, useState } from "react";
import { buildBm25, searchBm25, type Scored } from "./lib/bm25";
import type { Chunk } from "./lib/chunk";
import { reciprocalRankFusion } from "./lib/fusion";
import type { StoredDoc } from "./lib/store";
import { searchVectors } from "./lib/vector";

export type Mode = "hybrid" | "semantic" | "keyword";

export interface Result {
  chunk: Chunk;
  docName: string;
  score: number; // 0–100, relativo ao melhor resultado
  byKeyword: boolean;
  byMeaning: boolean;
}

export interface SearchOutput {
  query: string;
  mode: Mode;
  results: Result[];
  usedFallback: boolean; // pediu IA mas ela ainda não estava pronta
  ms: number;
}

const TOP = 8;
// Diferença máxima de similaridade em relação ao melhor trecho (calibrado para o e5-small).
const SEMANTIC_GAP = 0.05;

export function useSearch(docs: StoredDoc[], embedQuery: (q: string) => Promise<Float32Array>, modelReady: boolean) {
  const [output, setOutput] = useState<SearchOutput | null>(null);
  const [searching, setSearching] = useState(false);

  // Junta os trechos de todos os documentos num índice só.
  const corpus = useMemo(() => {
    const chunks: Chunk[] = [];
    const vectors: (Float32Array | null)[] = [];
    const names = new Map<string, string>();
    for (const d of docs) {
      names.set(d.id, d.name);
      d.chunks.forEach((c, i) => {
        chunks.push(c);
        vectors.push(d.embeddings?.[i] ?? null);
      });
    }
    return { chunks, vectors, names, bm25: buildBm25(chunks.map((c) => c.text)) };
  }, [docs]);

  async function search(query: string, mode: Mode) {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    const t0 = performance.now();
    try {
      const keyword = mode !== "semantic" ? searchBm25(corpus.bm25, q).slice(0, 30) : [];
      let meaning: Scored[] = [];
      const hasVectors = corpus.vectors.some(Boolean);
      const wantsAI = mode !== "keyword";
      const canUseAI = wantsAI && modelReady && hasVectors;
      if (canUseAI) {
        const qv = await embedQuery(q);
        const idx = corpus.vectors.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
        meaning = searchVectors(qv, idx.map((i) => corpus.vectors[i]!), SEMANTIC_GAP)
          .map((r) => ({ index: idx[r.index], score: r.score }))
          .slice(0, 30);
      }
      const usedFallback = wantsAI && !canUseAI;
      const effectiveKeyword = usedFallback && mode === "semantic" ? searchBm25(corpus.bm25, q).slice(0, 30) : keyword;

      let ranked: Scored[];
      if (mode === "hybrid" && meaning.length) ranked = reciprocalRankFusion([effectiveKeyword, meaning], [0.6, 1]);
      else if (meaning.length) ranked = meaning;
      else ranked = effectiveKeyword;

      const kwSet = new Set(effectiveKeyword.slice(0, 15).map((r) => r.index));
      const meSet = new Set(meaning.slice(0, 15).map((r) => r.index));
      const best = ranked[0]?.score || 1;
      const results = ranked.slice(0, TOP).map((r) => {
        const chunk = corpus.chunks[r.index];
        return {
          chunk,
          docName: corpus.names.get(chunk.docId) ?? "",
          score: Math.round((r.score / best) * 100),
          byKeyword: kwSet.has(r.index),
          byMeaning: meSet.has(r.index),
        };
      });
      setOutput({ query: q, mode, results, usedFallback, ms: Math.round(performance.now() - t0) });
    } finally {
      setSearching(false);
    }
  }

  return { output, searching, search, chunkCount: corpus.chunks.length };
}
