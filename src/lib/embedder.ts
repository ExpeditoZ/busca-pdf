import type { WorkerRequest, WorkerResponse } from "../worker/embed.worker";

type Listener = (msg: WorkerResponse) => void;

/** Interface simples (com Promises) para conversar com o worker da IA. */
export class Embedder {
  private worker: Worker;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: Float32Array[]) => void; reject: (e: Error) => void }>();
  private listeners = new Set<Listener>();
  private readyPromise: Promise<void>;

  constructor() {
    this.worker = new Worker(new URL("../worker/embed.worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.type === "embedded") {
        this.pending.get(msg.id)?.resolve(msg.vectors);
        this.pending.delete(msg.id);
      } else if (msg.type === "error" && msg.id !== undefined) {
        this.pending.get(msg.id)?.reject(new Error(msg.message));
        this.pending.delete(msg.id);
      }
      this.listeners.forEach((l) => l(msg));
    };
    this.readyPromise = new Promise((resolve, reject) => {
      const off = this.on((msg) => {
        if (msg.type === "ready") {
          off();
          resolve();
        } else if (msg.type === "error" && msg.id === undefined) {
          off();
          reject(new Error(msg.message));
        }
      });
    });
    this.send({ type: "load" });
  }

  ready() {
    return this.readyPromise;
  }

  on(l: Listener) {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  embed(texts: string[], kind: "query" | "passage"): Promise<Float32Array[]> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.send({ type: "embed", id, texts, kind });
    });
  }

  private send(msg: WorkerRequest) {
    this.worker.postMessage(msg);
  }
}
