# 🔎 Busca Inteligente em PDFs

**Pergunte em português e encontre o trecho certo nos seus PDFs, com IA rodando 100% no navegador.**
Sem servidor, sem chave de API, sem custo, e nenhum arquivo sai do seu computador.

👉 **Demo:** https://expeditoz.github.io/busca-pdf/

![Testes e deploy](https://github.com/ExpeditoZ/busca-pdf/actions/workflows/deploy.yml/badge.svg)

---

## O que ele faz

- Você arrasta um ou mais PDFs (ou usa os de exemplo) e faz uma pergunta em linguagem natural.
- A busca entende o **sentido**: “quantas faltas posso ter?” encontra o trecho sobre *frequência mínima de 75%*, mesmo sem a palavra “faltas” no texto.
- Cada resultado mostra o documento, a página e as palavras que coincidiram. Um clique abre a **página do PDF** ao lado.
- Três modos: **Híbrida** (padrão), **Por sentido** (IA) e **Palavra-chave** (BM25).
- Tudo fica salvo no navegador: ao voltar, seus documentos já estão lá, prontos.

## Como funciona

```
PDF ──► PDF.js extrai o texto por página ──► limpeza (rodapés, hifenização)
    ──► divisão em trechos de ~420 caracteres com 1 frase de sobreposição
    ──► modelo multilingual-e5-small (Transformers.js, num Web Worker) ──► vetor de 384 dimensões
    ──► IndexedDB

Pergunta ──► vetor ──► similaridade de cosseno ──┐
         └─► BM25 (termos exatos) ───────────────┴─► Reciprocal Rank Fusion ponderado ──► resultados
```

| Decisão | Por quê |
|---|---|
| **IA no navegador** (Transformers.js + ONNX/WebAssembly) | Custo zero de hospedagem e privacidade total: o PDF nunca é enviado. O modelo (~110 MB) é baixado uma vez e fica em cache. |
| **Web Worker** para o modelo | Gerar vetores é pesado; rodar fora da thread principal mantém a interface fluida. |
| **Busca híbrida** (vetores + BM25) | Vetores entendem paráfrases; BM25 é imbatível para nomes, siglas e números. Juntos cobrem os dois casos. |
| **Reciprocal Rank Fusion** | Une rankings usando só a posição, sem precisar comparar notas de escalas diferentes. O sentido tem peso 1 e a palavra-chave 0,6. |
| **Corte relativo** nos resultados semânticos | Modelos de embedding dão notas parecidas até para textos sem relação; descartamos o que fica muito abaixo do melhor trecho. |
| **Trechos com sobreposição** | Evita perder uma ideia que ficou dividida entre dois trechos. |
| **IndexedDB** | PDFs, trechos e vetores persistem entre visitas; nada é reprocessado. |

A busca por palavra-chave funciona **na hora**, mesmo enquanto o modelo de IA ainda está sendo baixado. A interface avisa quando isso acontece.

## Tecnologias

React 19 · TypeScript · Vite · PDF.js · Transformers.js (`Xenova/multilingual-e5-small`) · IndexedDB (`idb-keyval`) · Vitest · GitHub Actions · GitHub Pages

## Rodando localmente

```bash
npm install
npm run dev        # http://localhost:5173/busca-pdf/
npm test           # testes unitários (Vitest)
npm run build      # verificação de tipos + build de produção
```

Os PDFs de exemplo (textos fictícios) são gerados por `node scripts/gerar-exemplos.mjs`.

## Estrutura

```
src/
  lib/
    text.ts        normalização, stopwords e radicais em português
    chunk.ts       limpeza do texto e divisão em trechos
    bm25.ts        busca por palavra-chave
    vector.ts      similaridade de cosseno e corte relativo
    fusion.ts      Reciprocal Rank Fusion ponderado
    highlight.ts   destaque dos termos encontrados
    pdf.ts         leitura e renderização de PDFs (PDF.js)
    store.ts       persistência no IndexedDB
    embedder.ts    comunicação com o worker
  worker/embed.worker.ts   modelo de IA em segundo plano
  useLibrary.ts    fila de processamento dos documentos
  useSearch.ts     busca híbrida
```

## Limitações conhecidas

- PDFs escaneados (só imagem) não têm texto para extrair. O app avisa quando isso acontece.
- O primeiro acesso baixa o modelo (~110 MB); em conexões lentas leva alguns segundos.
- A ferramenta **encontra e cita** trechos; ela não escreve respostas novas como um chatbot.

## Deploy

Cada push na `main` roda os testes, gera o build e publica no GitHub Pages pelo GitHub Actions, sem custo.

---

Feito por **Expedito Farias de Melo** · [Portfólio](https://expeditoz.github.io/portfolio/) · [LinkedIn](https://www.linkedin.com/in/expedito-farias-de-melo-259b55342/)

Desenvolvido com apoio do Claude Code como par de programação.

Licença MIT.
