import { useEffect, useRef, useState } from "react";
import { renderPage, type PdfDoc } from "../lib/pdf";
import { Highlighted } from "./Highlighted";

interface Props {
  docName: string;
  page: number;
  pages: number;
  excerpt: string;
  query: string;
  loadPdf: () => Promise<PdfDoc>;
  onClose: () => void;
}

/** Painel lateral que mostra a página do PDF onde o trecho foi encontrado. */
export function PagePreview({ docName, page: initialPage, pages, excerpt, query, loadPdf, onClose }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(true);

  useEffect(() => setPage(initialPage), [initialPage, docName]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadPdf()
      .then((pdf) => {
        if (alive && canvas.current) return renderPage(pdf, page, canvas.current, Math.min(560, (box.current?.clientWidth ?? 560) - 4));
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [loadPdf, page]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <aside className="preview" role="dialog" aria-label={`Página ${page} de ${docName}`}>
      <header className="preview-head">
        <div>
          <strong title={docName}>{docName}</strong>
          <span className="muted">
            Página {page} de {pages}
          </span>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Fechar pré-visualização">
          ✕
        </button>
      </header>
      {page === initialPage && (
        <blockquote className="preview-excerpt">
          <Highlighted text={excerpt} query={query} />
        </blockquote>
      )}
      <div className="preview-canvas" ref={box}>
        {loading && <div className="skeleton" />}
        <canvas ref={canvas} />
      </div>
      <footer className="preview-nav">
        <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          ← Anterior
        </button>
        <button className="btn ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>
          Próxima →
        </button>
      </footer>
    </aside>
  );
}
