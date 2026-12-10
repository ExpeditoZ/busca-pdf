/**
 * Divide o texto de cada página em trechos ("chunks") de tamanho parecido.
 * Trechos pequenos deixam a busca mais precisa; a sobreposição de uma frase
 * evita perder uma ideia que ficou dividida entre dois trechos.
 */

export interface PageText {
  page: number; // começa em 1
  text: string;
}

export interface Chunk {
  id: string;
  docId: string;
  page: number;
  text: string;
}

export interface ChunkOptions {
  maxChars?: number;
  overlapSentences?: number;
}

/** Separa frases sem quebrar abreviações comuns como "Art." ou "p. ex.". */
export function splitSentences(text: string): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const parts = clean.split(/(?<=[.!?;:])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9"“(])/u);
  const out: string[] = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    if (prev && /\b(art|arts|inc|fig|pág|p|ex|sr|sra|dr|dra|prof|nº)\.$/i.test(prev)) {
      out[out.length - 1] = prev + " " + p;
    } else {
      out.push(p);
    }
  }
  return out;
}

export function chunkPages(docId: string, pages: PageText[], opts: ChunkOptions = {}): Chunk[] {
  const maxChars = opts.maxChars ?? 420;
  const overlap = opts.overlapSentences ?? 1;
  const chunks: Chunk[] = [];

  for (const { page, text } of pages) {
    const sentences = splitSentences(text).flatMap((s) => hardWrap(s, maxChars));
    let start = 0;
    while (start < sentences.length) {
      let end = start;
      let size = 0;
      while (end < sentences.length && (size === 0 || size + sentences[end].length + 1 <= maxChars)) {
        size += sentences[end].length + 1;
        end++;
      }
      chunks.push({
        id: `${docId}:${page}:${chunks.length}`,
        docId,
        page,
        text: sentences.slice(start, end).join(" "),
      });
      if (end >= sentences.length) break;
      start = Math.max(start + 1, end - overlap);
    }
  }
  return chunks;
}

/** Frases gigantes (tabelas, listas sem pontuação) são cortadas em pedaços. */
function hardWrap(sentence: string, maxChars: number): string[] {
  if (sentence.length <= maxChars) return [sentence];
  const out: string[] = [];
  let rest = sentence;
  while (rest.length > maxChars) {
    let cut = rest.lastIndexOf(" ", maxChars);
    if (cut < maxChars / 2) cut = maxChars;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/**
 * Junta palavras hifenizadas na quebra de linha e remove rodapés como
 * "Página 3 de 5", que só atrapalham a busca.
 */
export function cleanPageText(text: string): string {
  return text
    .replace(/-\n(\p{Ll})/gu, "$1")
    .split("\n")
    .filter((line) => !/^\s*(p[áa]gina|p[áa]g\.?|page)\s*\d+(\s*(de|of|\/)\s*\d+)?\s*$/i.test(line))
    .join("\n");
}
