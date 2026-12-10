import { describe, expect, it } from "vitest";
import { chunkPages, cleanPageText, splitSentences } from "./chunk";

describe("splitSentences", () => {
  it("separa frases e mantém abreviações juntas", () => {
    const s = splitSentences("Conforme o Art. 5 da norma. A prova vale 10 pontos! Tudo certo?");
    expect(s).toEqual(["Conforme o Art. 5 da norma.", "A prova vale 10 pontos!", "Tudo certo?"]);
  });

  it("devolve lista vazia para texto vazio", () => {
    expect(splitSentences("   ")).toEqual([]);
  });
});

describe("chunkPages", () => {
  const frase = (n: number) => `Esta é a frase número ${n} do documento de teste.`;
  const texto = Array.from({ length: 30 }, (_, i) => frase(i + 1)).join(" ");

  it("respeita o tamanho máximo e guarda a página", () => {
    const chunks = chunkPages("doc", [{ page: 3, text: texto }], { maxChars: 200 });
    expect(chunks.length).toBeGreaterThan(3);
    for (const c of chunks) {
      expect(c.text.length).toBeLessThanOrEqual(200);
      expect(c.page).toBe(3);
      expect(c.docId).toBe("doc");
    }
  });

  it("sobrepõe uma frase entre trechos vizinhos", () => {
    const [a, b] = chunkPages("doc", [{ page: 1, text: texto }], { maxChars: 200 });
    const ultimaDeA = a.text.split(/(?<=\.)\s/).pop()!;
    expect(b.text.startsWith(ultimaDeA)).toBe(true);
  });

  it("corta frases enormes sem pontuação", () => {
    const enorme = "palavra ".repeat(300);
    const chunks = chunkPages("doc", [{ page: 1, text: enorme }], { maxChars: 100 });
    expect(chunks.every((c) => c.text.length <= 100)).toBe(true);
  });

  it("gera ids únicos", () => {
    const chunks = chunkPages("doc", [{ page: 1, text: texto }, { page: 2, text: texto }], { maxChars: 150 });
    expect(new Set(chunks.map((c) => c.id)).size).toBe(chunks.length);
  });
});

describe("cleanPageText", () => {
  it("remove rodapé de numeração de página", () => {
    expect(cleanPageText("Texto do documento.\nPágina 3 de 5\n")).toBe("Texto do documento.\n");
    expect(cleanPageText("Fim.\n  pág. 12 \n")).toBe("Fim.\n");
  });

  it("junta palavras hifenizadas na quebra de linha", () => {
    expect(cleanPageText("avalia-\nção final")).toBe("avaliação final");
  });

  it("não remove frases que só citam uma página", () => {
    expect(cleanPageText("Veja a página 3 para detalhes.")).toBe("Veja a página 3 para detalhes.");
  });
});
