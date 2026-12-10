import { describe, expect, it } from "vitest";
import { normalize, stem, tokenize } from "./text";

describe("text", () => {
  it("remove acentos e deixa minúsculo", () => {
    expect(normalize("Avaliação ÚNICA")).toBe("avaliacao unica");
  });

  it("reduz plurais ao mesmo radical", () => {
    expect(stem("avaliacoes")).toBe(stem("avaliacao"));
    expect(stem("provas")).toBe(stem("prova"));
    expect(stem("finais")).toBe("final");
  });

  it("tira stopwords e pontuação", () => {
    expect(tokenize("Qual é a nota mínima para aprovação?")).toEqual(["nota", "minima", "aprovacao"]);
  });
});
