import { useCallback, useState } from "react";
import { Highlighted } from "./components/Highlighted";
import { PagePreview } from "./components/PagePreview";
import { Sidebar } from "./components/Sidebar";
import { useLibrary, type ModelState } from "./useLibrary";
import { useSearch, type Mode, type Result } from "./useSearch";

const SAMPLES = ["regimento-escolar-exemplo.pdf", "guia-seguranca-digital.pdf"];
const SUGGESTIONS = [
  "o que acontece se eu tirar nota baixa?",
  "quantas faltas posso ter?",
  "como criar uma senha forte",
  "recebi uma mensagem pedindo código do WhatsApp",
];
const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "hybrid", label: "Híbrida", hint: "Combina sentido e palavra-chave (recomendado)" },
  { id: "semantic", label: "Por sentido", hint: "IA: encontra trechos com o mesmo significado, mesmo com outras palavras" },
  { id: "keyword", label: "Palavra-chave", hint: "BM25: termos exatos, nomes e números" },
];

export default function App() {
  const lib = useLibrary();
  const modelReady = lib.model.status === "ready";
  const { output, searching, search, chunkCount } = useSearch(lib.docs, lib.embedQuery, modelReady);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Mode>("hybrid");
  const [selected, setSelected] = useState<Result | null>(null);

  const onFiles = async (files: File[]) => {
    for (const f of files) await lib.addFile(f.name, await f.arrayBuffer());
  };

  const onSamples = async () => {
    for (const name of SAMPLES) {
      if (lib.docs.some((d) => d.name === name)) continue;
      const res = await fetch(`${import.meta.env.BASE_URL}exemplos/${name}`);
      await lib.addFile(name, await res.arrayBuffer());
    }
  };

  const run = (q = query, m = mode) => {
    setQuery(q);
    search(q, m);
  };

  const selectedDoc = selected && lib.docs.find((d) => d.id === selected.chunk.docId);
  const loadPdf = useCallback(() => lib.getPdf(selected!.chunk.docId), [lib.getPdf, selected]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">🔎</span>
          <div>
            <h1>Busca Inteligente em PDFs</h1>
            <p className="muted">Pergunte em português e encontre o trecho certo, com IA rodando no seu navegador.</p>
          </div>
        </div>
        <div className="top-badges">
          <span className="pill ok" title="Nenhum arquivo é enviado para servidor">🔒 100% local</span>
          <ModelBadge model={lib.model} />
        </div>
      </header>

      <div className="layout">
        <Sidebar
          docs={lib.docs}
          job={lib.job}
          busy={lib.busy}
          model={lib.model}
          onFiles={onFiles}
          onSamples={onSamples}
          onRemove={lib.remove}
        />

        <main className="main">
          {lib.error && (
            <div className="alert" role="alert">
              {lib.error}
              <button className="icon-btn" onClick={() => lib.setError(null)} aria-label="Fechar aviso">
                ✕
              </button>
            </div>
          )}

          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              run();
            }}
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lib.docs.length ? "Faça uma pergunta sobre seus documentos…" : "Adicione um PDF para começar"}
              disabled={!lib.docs.length}
              aria-label="Pergunta"
            />
            <button className="btn primary" disabled={!lib.docs.length || !query.trim() || searching}>
              {searching ? "Buscando…" : "Buscar"}
            </button>
          </form>

          <div className="modes" role="radiogroup" aria-label="Tipo de busca">
            {MODES.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={mode === m.id}
                className={`chip ${mode === m.id ? "active" : ""}`}
                title={m.hint}
                onClick={() => {
                  setMode(m.id);
                  if (output) run(output.query, m.id);
                }}
              >
                {m.label}
              </button>
            ))}
            <span className="muted small mode-hint">{MODES.find((m) => m.id === mode)?.hint}</span>
          </div>

          {lib.docs.length > 0 && !output && (
            <div className="suggestions">
              <span className="muted small">Experimente:</span>
              {SUGGESTIONS.map((s) => (
                <button key={s} className="chip" onClick={() => run(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {output && (
            <section className="results" aria-live="polite">
              <p className="muted small">
                {output.results.length} resultado(s) em {chunkCount} trechos · {output.ms} ms
                {output.usedFallback && " · a IA ainda está carregando, então usei só palavra-chave"}
              </p>
              {output.results.length === 0 && (
                <div className="empty">
                  Nada encontrado para “{output.query}”. Tente outras palavras ou a busca <b>Por sentido</b>.
                </div>
              )}
              {output.results.map((r) => (
                <article key={r.chunk.id} className={`result ${selected?.chunk.id === r.chunk.id ? "selected" : ""}`}>
                  <header>
                    <span className="doc-name">{r.docName}</span>
                    <span className="muted small">pág. {r.chunk.page}</span>
                    <span className="tags">
                      {r.byMeaning && <span className="tag meaning">sentido</span>}
                      {r.byKeyword && <span className="tag keyword">palavra-chave</span>}
                    </span>
                    <span className="score" title="Relevância relativa ao melhor resultado">
                      <span style={{ width: `${r.score}%` }} />
                    </span>
                  </header>
                  <p>
                    <Highlighted text={r.chunk.text} query={output.query} />
                  </p>
                  <button className="btn ghost small" onClick={() => setSelected(r)}>
                    Ver no PDF →
                  </button>
                </article>
              ))}
            </section>
          )}

          {!output && <HowItWorks />}
        </main>

        {selected && selectedDoc && (
          <PagePreview
            docName={selectedDoc.name}
            page={selected.chunk.page}
            pages={selectedDoc.pages}
            excerpt={selected.chunk.text}
            query={output?.query ?? ""}
            loadPdf={loadPdf}
            onClose={() => setSelected(null)}
          />
        )}
      </div>

      <footer className="footer muted small">
        Feito por <a href="https://expeditoz.github.io/portfolio/">Expedito Farias</a> ·{" "}
        <a href="https://github.com/ExpeditoZ/busca-pdf">código no GitHub</a> · React, TypeScript, PDF.js e Transformers.js
      </footer>
    </div>
  );
}

function ModelBadge({ model }: { model: ModelState }) {
  if (model.status === "ready") return <span className="pill ok">🧠 IA pronta</span>;
  if (model.status === "error")
    return (
      <span className="pill warn" title={model.message}>
        IA indisponível · busca por palavra-chave
      </span>
    );
  const pct = model.total ? Math.round((model.loaded / model.total) * 100) : 0;
  return (
    <span className="pill" title="Download único; depois fica em cache no navegador">
      🧠 Baixando IA… {pct}%
    </span>
  );
}

function HowItWorks() {
  return (
    <section className="how">
      <h2>Como funciona</h2>
      <ol>
        <li>
          <b>Leitura</b> — o PDF.js extrai o texto de cada página e ele é dividido em trechos curtos, com uma frase de
          sobreposição.
        </li>
        <li>
          <b>Vetores</b> — um modelo de IA multilíngue (<code>multilingual-e5-small</code>) transforma cada trecho em 384
          números que representam o seu sentido. Ele roda em um Web Worker, no seu computador.
        </li>
        <li>
          <b>Busca híbrida</b> — a pergunta vira vetor e é comparada com os trechos (similaridade de cosseno). Em
          paralelo, o BM25 procura as palavras exatas. Os dois rankings são unidos com <i>Reciprocal Rank Fusion</i>.
        </li>
        <li>
          <b>Privacidade</b> — PDFs, trechos e vetores ficam no IndexedDB do navegador. Nada é enviado para servidor.
        </li>
      </ol>
    </section>
  );
}
