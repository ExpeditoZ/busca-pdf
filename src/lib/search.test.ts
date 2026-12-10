import { describe, expect, it } from "vitest";
import { buildBm25, searchBm25 } from "./bm25";
import { reciprocalRankFusion } from "./fusion";
import { highlight } from "./highlight";
import { dot, searchVectors } from "./vector";

const textos = [
  "A média mínima para aprovação é 6,0 em cada disciplina.",
  "O aluno pode faltar até 25% das aulas.",
  "A biblioteca abre de segunda a sexta, das 8h às 21h.",
  "Quem não atingir a média faz a prova de recuperação.",
];

describe("BM25", () => {
  const idx = buildBm25(textos);

  it("encontra o trecho com os termos da pergunta", () => {
    const [top] = searchBm25(idx, "qual a média para aprovação");
    expect(top.index).toBe(0);
  });

  it("ignora acento e plural", () => {
    const [top] = searchBm25(idx, "provas de recuperacao");
    expect(top.index).toBe(3);
  });

  it("não devolve nada sem termos em comum", () => {
    expect(searchBm25(idx, "estacionamento")).toEqual([]);
  });
});

describe("vetores", () => {
  it("calcula o produto escalar", () => {
    expect(dot([1, 2, 3], [4, 5, 6])).toBe(32);
  });

  it("ordena por similaridade", () => {
    const r = searchVectors([1, 0], [[0, 1], [1, 0], [0.7, 0.7]]);
    expect(r.map((x) => x.index)).toEqual([1, 2, 0]);
  });

  it("corta resultados muito abaixo do melhor", () => {
    const r = searchVectors([1, 0], [[0, 1], [1, 0], [0.97, 0.24]], 0.05);
    expect(r.map((x) => x.index)).toEqual([1, 2]);
  });
});

describe("Reciprocal Rank Fusion", () => {
  it("prioriza quem aparece bem nas duas listas", () => {
    const a = [{ index: 1, score: 9 }, { index: 2, score: 5 }, { index: 3, score: 1 }];
    const b = [{ index: 2, score: 0.9 }, { index: 3, score: 0.8 }, { index: 1, score: 0.1 }];
    expect(reciprocalRankFusion([a, b])[0].index).toBe(2);
  });

  it("respeita o peso de cada lista", () => {
    const a = [{ index: 1, score: 9 }, { index: 2, score: 5 }];
    const b = [{ index: 2, score: 0.9 }, { index: 1, score: 0.1 }];
    expect(reciprocalRankFusion([a, b], [0.5, 1])[0].index).toBe(2);
    expect(reciprocalRankFusion([a, b], [1, 0.5])[0].index).toBe(1);
  });
});

describe("highlight", () => {
  it("marca palavras da pergunta ignorando acento e maiúsculas", () => {
    const segs = highlight("A Média mínima é 6.", "media minima");
    expect(segs.filter((s) => s.match).map((s) => s.text)).toEqual(["Média mínima"].flatMap((x) => x.split(" ")));
    expect(segs.map((s) => s.text).join("")).toBe("A Média mínima é 6.");
  });
});
