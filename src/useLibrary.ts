import { useCallback, useEffect, useRef, useState } from "react";
import { chunkPages } from "./lib/chunk";
import { Embedder } from "./lib/embedder";
import { extractPages, openPdf, type PdfDoc } from "./lib/pdf";
import { loadDocs, removeDoc, saveDoc, type StoredDoc } from "./lib/store";

export type ModelState =
  | { status: "loading"; loaded: number; total: number }
  | { status: "ready" }
  | { status: "error"; message: string };

export interface IndexJob {
  docId: string;
  done: number;
  total: number;
}

const BATCH = 16;

/**
 * Guarda a "biblioteca" de PDFs: abrir, extrair texto, dividir em trechos,
 * gerar os vetores com a IA (em fila, um documento por vez) e salvar.
 */
export function useLibrary() {
  const [docs, setDocs] = useState<StoredDoc[]>([]);
  const [model, setModel] = useState<ModelState>({ status: "loading", loaded: 0, total: 0 });
  const [job, setJob] = useState<IndexJob | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const embedder = useRef<Embedder | null>(null);
  const pdfs = useRef(new Map<string, Promise<PdfDoc>>());
  const queue = useRef<Promise<void>>(Promise.resolve());

  const getEmbedder = () => (embedder.current ??= new Embedder());

  const indexDoc = useCallback((doc: StoredDoc) => {
    queue.current = queue.current.then(async () => {
      const emb = getEmbedder();
      try {
        await emb.ready();
        const texts = doc.chunks.map((c) => c.text);
        const vectors: Float32Array[] = [];
        for (let i = 0; i < texts.length; i += BATCH) {
          setJob({ docId: doc.id, done: i, total: texts.length });
          vectors.push(...(await emb.embed(texts.slice(i, i + BATCH), "passage")));
        }
        const updated = { ...doc, embeddings: vectors };
        await saveDoc(updated);
        setDocs((ds) => ds.map((d) => (d.id === doc.id ? updated : d)));
      } catch (e) {
        setError(`Não foi possível analisar "${doc.name}" com a IA: ${(e as Error).message}`);
      } finally {
        setJob(null);
      }
    });
  }, []);

  useEffect(() => {
    const emb = getEmbedder();
    const off = emb.on((msg) => {
      if (msg.type === "progress") setModel({ status: "loading", loaded: msg.loaded, total: msg.total });
      if (msg.type === "ready") setModel({ status: "ready" });
      if (msg.type === "error" && msg.id === undefined) setModel({ status: "error", message: msg.message });
    });
    loadDocs().then((saved) => {
      setDocs(saved);
      saved.filter((d) => !d.embeddings).forEach(indexDoc);
    });
    return () => {
      off();
    };
  }, [indexDoc]);

  const addFile = useCallback(
    async (name: string, data: ArrayBuffer) => {
      setError(null);
      try {
        setBusy(`Lendo "${name}"…`);
        const pdf = await openPdf(data);
        const pages = await extractPages(pdf, (n, total) => setBusy(`Lendo "${name}" — página ${n} de ${total}`));
        const id = crypto.randomUUID();
        const chunks = chunkPages(id, pages);
        if (chunks.length === 0) {
          setError(`"${name}" não tem texto selecionável (pode ser um PDF escaneado, só com imagens).`);
          return;
        }
        const doc: StoredDoc = { id, name, size: data.byteLength, pages: pdf.numPages, addedAt: Date.now(), data, chunks, embeddings: null };
        pdfs.current.set(id, Promise.resolve(pdf));
        await saveDoc(doc);
        setDocs((ds) => [...ds, doc]);
        indexDoc(doc);
      } catch (e) {
        setError(`Não consegui abrir "${name}". Confira se é um PDF válido. (${(e as Error).message})`);
      } finally {
        setBusy(null);
      }
    },
    [indexDoc],
  );

  const remove = useCallback(async (id: string) => {
    await removeDoc(id);
    pdfs.current.delete(id);
    setDocs((ds) => ds.filter((d) => d.id !== id));
  }, []);

  const getPdf = useCallback(
    (id: string) => {
      let p = pdfs.current.get(id);
      if (!p) {
        const doc = docs.find((d) => d.id === id);
        if (!doc) return Promise.reject(new Error("Documento não encontrado"));
        p = openPdf(doc.data);
        pdfs.current.set(id, p);
      }
      return p;
    },
    [docs],
  );

  const embedQuery = useCallback(async (q: string) => (await getEmbedder().embed([q], "query"))[0], []);

  return { docs, model, job, busy, error, setError, addFile, remove, getPdf, embedQuery };
}
