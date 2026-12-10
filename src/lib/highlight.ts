import { normalize, stem, tokenize } from "./text";

export interface Segment {
  text: string;
  match: boolean;
}

/**
 * Marca no trecho as palavras que batem com a pergunta (ignorando acentos,
 * maiúsculas e plural), para o usuário ver por que o trecho apareceu.
 */
export function highlight(text: string, query: string): Segment[] {
  const terms = new Set(tokenize(query));
  if (terms.size === 0) return [{ text, match: false }];
  const segments: Segment[] = [];
  const re = /[\p{L}\p{N}]+/gu;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const word = m[0];
    const start = m.index ?? 0;
    if (terms.has(stem(normalize(word)))) {
      if (start > last) segments.push({ text: text.slice(last, start), match: false });
      segments.push({ text: word, match: true });
      last = start + word.length;
    }
  }
  if (last < text.length) segments.push({ text: text.slice(last), match: false });
  return merge(segments);
}

function merge(segs: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const s of segs) {
    const prev = out[out.length - 1];
    if (prev && prev.match === s.match) prev.text += s.text;
    else out.push({ ...s });
  }
  return out;
}
