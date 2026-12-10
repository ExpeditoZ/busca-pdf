import { useRef, useState } from "react";
import type { StoredDoc } from "../lib/store";
import type { IndexJob, ModelState } from "../useLibrary";

interface Props {
  docs: StoredDoc[];
  job: IndexJob | null;
  busy: string | null;
  model: ModelState;
  onFiles: (files: File[]) => void;
  onSamples: () => void;
  onRemove: (id: string) => void;
}

const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

export function Sidebar({ docs, job, busy, model, onFiles, onSamples, onRemove }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  return (
    <aside className="sidebar">
      <div
        className={`drop ${over ? "over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          onFiles([...e.dataTransfer.files].filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")));
        }}
        onClick={() => input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
      >
        <div className="drop-icon">📄</div>
        <strong>Solte seus PDFs aqui</strong>
        <span className="muted">ou clique para escolher</span>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(e) => {
            onFiles([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      <button className="btn ghost full" onClick={onSamples}>
        Usar PDFs de exemplo
      </button>

      {busy && <p className="status">{busy}</p>}

      <h2 className="side-title">Documentos ({docs.length})</h2>
      {docs.length === 0 && <p className="muted small">Nenhum documento ainda. Os arquivos ficam só no seu navegador.</p>}
      <ul className="doc-list">
        {docs.map((d) => {
          const indexing = job?.docId === d.id;
          return (
            <li key={d.id} className="doc">
              <div className="doc-info">
                <strong title={d.name}>{d.name}</strong>
                <span className="muted small">
                  {d.pages} pág. · {d.chunks.length} trechos · {kb(d.size)}
                </span>
                {d.embeddings ? (
                  <span className="pill ok">Pronto para busca com IA</span>
                ) : indexing ? (
                  <span className="pill">
                    Analisando com IA… {Math.round((job.done / job.total) * 100)}%
                  </span>
                ) : (
                  <span className="pill">{model.status === "error" ? "Só palavra-chave" : "Na fila da IA"}</span>
                )}
              </div>
              <button className="icon-btn" onClick={() => onRemove(d.id)} aria-label={`Remover ${d.name}`}>
                🗑
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
