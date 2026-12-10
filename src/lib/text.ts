/**
 * Normalização e tokenização de texto em português.
 * Usado pela busca por palavra-chave (BM25) e pelo destaque dos trechos.
 */

// Palavras muito comuns que não ajudam a diferenciar um trecho do outro.
const STOPWORDS = new Set(
  (
    "a o e é de do da dos das em no na nos nas um uma uns umas para por com sem " +
    "que se ao aos à às ou como mais mas também já não sim seu sua seus suas " +
    "ele ela eles elas isso isto esse essa este esta pelo pela pelos pelas " +
    "qual quais quando onde ser ter há foi são está estão sobre entre até " +
    "me minha meu nós vocês você lhe lhes muito pode deve cada todo toda todos todas"
  )
    .split(/\s+/)
    .map(stripAccents),
);

/** Remove acentos: "Avaliação" -> "Avaliacao". */
export function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Minúsculas e sem acento, para comparar palavras de forma tolerante. */
export function normalize(s: string): string {
  return stripAccents(s.toLowerCase());
}

/**
 * Radical bem simples para o português: corta plurais e algumas terminações
 * comuns para que "provas" encontre "prova" e "avaliações" encontre "avaliação".
 */
export function stem(word: string): string {
  if (word.length <= 3) return word;
  const rules: [RegExp, string][] = [
    [/oes$/, "ao"],
    [/aes$/, "ao"],
    [/ais$/, "al"],
    [/eis$/, "el"],
    [/ns$/, "m"],
    [/res$/, "r"],
    [/(.{3,})s$/, "$1"],
  ];
  for (const [re, rep] of rules) {
    if (re.test(word)) return word.replace(re, rep);
  }
  return word;
}

/** Quebra o texto em termos normalizados, sem stopwords. */
export function tokenize(s: string): string[] {
  return normalize(s)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w))
    .map(stem);
}
