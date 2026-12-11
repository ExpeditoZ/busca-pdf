# 🔎 Busca Inteligente em PDFs

**Pergunte em português e encontre o trecho certo nos seus PDFs, com IA rodando 100% no navegador.**
Sem servidor, sem chave de API, sem custo, e nenhum arquivo sai do seu computador.

👉 **Demo:** https://expeditoz.github.io/busca-pdf/

![Testes e deploy](https://github.com/ExpeditoZ/busca-pdf/actions/workflows/deploy.yml/badge.svg)

---

## Por que fiz este projeto

Busca por palavra-chave falha quando a pessoa pergunta com outras palavras: quem procura "quantas faltas posso ter?" não acha um regulamento que fala em "frequência mínima". Eu queria resolver isso com busca semântica de verdade, mas sem servidor, sem pagar API e sem mandar o documento de ninguém para fora do computador. O desafio foi fazer embeddings, busca vetorial e ranking híbrido rodarem inteiros no navegador.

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

## Alternativas que descartei

| Alternativa | Por que não usei |
|---|---|
| API de embeddings paga (OpenAI, Cohere) | Exige chave e cobra por uso. A chave ficaria exposta num site estático, e o PDF sairia do computador do usuário. |
| Banco vetorial em servidor (pgvector, Pinecone) | Precisaria de backend e hospedagem paga. Para algumas centenas de trechos, comparar vetores em memória leva milissegundos. |
| Só busca por palavra-chave | Não entende paráfrase, que era o problema principal. |
| Só busca por sentido | Erra nomes próprios, siglas e números, onde a palavra exata importa. Por isso a busca é híbrida. |
| Modelo maior (e5-base) | Mais preciso, mas o download mais que dobra. O e5-small (~110 MB, 384 dimensões) foi o equilíbrio entre qualidade e tempo de carregamento. |

## Problemas que enfrentei e como resolvi

- **O primeiro ranking colocava um trecho menos relevante em primeiro lugar.** Um trecho com várias palavras da pergunta ganhava de outro que respondia de fato. Resolvi em três frentes:
  - dei mais peso ao sentido na fusão dos rankings (1 para o sentido, 0,6 para a palavra-chave);
  - passei a cortar resultados semânticos muito abaixo do melhor, com uma diferença máxima de 0,05 calibrada para o e5-small;
  - ajustei o tamanho dos trechos (~420 caracteres, com uma frase de sobreposição).
- **Modelos de embedding dão notas parecidas até para textos sem relação.** Um limite fixo de similaridade não funcionava: ou cortava tudo ou deixava lixo passar. Por isso o corte é **relativo ao melhor resultado** de cada pergunta, não um valor absoluto.
- **Rodapés e números de página poluíam os trechos.** A limpeza (rodapés como "Página 3 de 5" e palavras hifenizadas na quebra de linha) virou um módulo puro, com testes próprios, em vez de ficar espalhada pelo código de leitura do PDF.
- **Esperar a IA na primeira visita.** O modelo leva cerca de 14 segundos para ficar pronto no primeiro acesso. Para o usuário não ficar parado, a busca por palavra-chave funciona na hora, e a interface avisa quando a busca por sentido fica disponível.
- **CI no Linux com lockfile gerado no Windows.** O bundler usa um binário nativo por sistema operacional. Conferi que o `package-lock.json` inclui o binário de Linux, senão o `npm ci` do GitHub Actions falharia.

## Números

- **21 testes** unitários (trechos, limpeza, BM25, vetores, fusão e destaque), rodando a cada push.
- Modelo de ~110 MB, baixado uma vez e guardado em cache; ~14 s até ficar pronto na primeira visita.
- Vetores de 384 dimensões, comparados por produto interno (os vetores já vêm normalizados).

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

## Próximos passos

- Ler PDFs escaneados com OCR no navegador (Tesseract.js).
- Avaliar a busca com um conjunto fixo de perguntas e respostas esperadas, medindo acerto no top 3 a cada mudança no ranking.
- Gerar uma resposta resumida a partir dos trechos encontrados, com um modelo pequeno rodando no navegador, sempre citando a página de origem.

## Deploy

Cada push na `main` roda os testes, gera o build e publica no GitHub Pages pelo GitHub Actions, sem custo.

---

Feito por **Expedito Farias de Melo** · [Portfólio](https://expeditoz.github.io/portfolio/) · [LinkedIn](https://www.linkedin.com/in/expedito-farias-de-melo-259b55342/)

Desenvolvido com apoio do Claude Code como par de programação.

Licença MIT.
