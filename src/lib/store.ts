import { createStore, del, entries, set } from "idb-keyval";
import type { Chunk } from "./chunk";

/**
 * Tudo fica salvo no IndexedDB do próprio navegador: o PDF, os trechos e os
 * vetores. Ao recarregar a página nada precisa ser processado de novo, e
 * nenhum arquivo sai do computador do usuário.
 */
export interface StoredDoc {
  id: string;
  name: string;
  size: number;
  pages: number;
  addedAt: number;
  data: ArrayBuffer;
  chunks: Chunk[];
  embeddings: Float32Array[] | null; // null enquanto a IA não terminou
}

const store = createStore("busca-pdf", "docs");

export const saveDoc = (doc: StoredDoc) => set(doc.id, doc, store);
export const removeDoc = (id: string) => del(id, store);
export async function loadDocs(): Promise<StoredDoc[]> {
  const all = await entries<string, StoredDoc>(store);
  return all.map(([, d]) => d).sort((a, b) => a.addedAt - b.addedAt);
}
