/// <reference lib="webworker" />
import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

/**
 * Este worker roda o modelo de IA em segundo plano, para a tela não travar.
 * O modelo (multilingual-e5-small) entende português e transforma cada texto
 * num vetor de 384 números: textos com sentido parecido viram vetores próximos.
 * Ele é baixado uma única vez do Hugging Face e fica em cache no navegador.
 */
env.allowLocalModels = false;

export const MODEL_ID = "Xenova/multilingual-e5-small";

export type WorkerRequest =
  | { type: "load" }
  | { type: "embed"; id: number; texts: string[]; kind: "query" | "passage" };

export type WorkerResponse =
  | { type: "progress"; loaded: number; total: number }
  | { type: "ready" }
  | { type: "error"; id?: number; message: string }
  | { type: "embedded"; id: number; vectors: Float32Array[] };

let extractor: Promise<FeatureExtractionPipeline> | null = null;
const files = new Map<string, { loaded: number; total: number }>();

function post(msg: WorkerResponse, transfer: Transferable[] = []) {
  (self as unknown as DedicatedWorkerGlobalScope).postMessage(msg, transfer);
}

function load() {
  extractor ??= pipeline("feature-extraction", MODEL_ID, {
    dtype: "q8",
    progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status === "progress" && p.file) {
        files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
        let loaded = 0;
        let total = 0;
        for (const f of files.values()) {
          loaded += f.loaded;
          total += f.total;
        }
        post({ type: "progress", loaded, total });
      }
    },
  }) as Promise<FeatureExtractionPipeline>;
  return extractor;
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  try {
    if (msg.type === "load") {
      await load();
      post({ type: "ready" });
      return;
    }
    const model = await load();
    // O modelo e5 foi treinado com estes prefixos: "query:" para perguntas e
    // "passage:" para os trechos dos documentos.
    const input = msg.texts.map((t) => `${msg.kind}: ${t}`);
    const output = await model(input, { pooling: "mean", normalize: true });
    const [rows, dim] = output.dims as [number, number];
    const data = output.data as Float32Array;
    const vectors = Array.from({ length: rows }, (_, i) => data.slice(i * dim, (i + 1) * dim));
    post({ type: "embedded", id: msg.id, vectors }, vectors.map((v) => v.buffer));
  } catch (err) {
    post({ type: "error", id: "id" in msg ? msg.id : undefined, message: String((err as Error)?.message ?? err) });
  }
};
