// Small ranking helper: matches whole words, word beginnings and one-letter typos.
const STOP = new Set(["a", "an", "and", "the", "to", "of", "my", "for", "on", "in", "is", "how", "i"]);

export const words = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

export function queryWords(query) {
  const all = words(query);
  const useful = all.filter((w) => !STOP.has(w));
  return useful.length ? useful : all;
}

// True when a and b differ by one added, missing, changed or swapped letter.
function oneTypo(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

function wordScore(term, word) {
  if (word === term) return 1;
  if (term.length >= 2 && word.startsWith(term)) return 0.8;
  // Typos: compare with the whole word, or with its beginning while still typing.
  if (term.length >= 4 && (oneTypo(term, word) || oneTypo(term, word.slice(0, term.length)))) return 0.5;
  return 0;
}

// fields: [[words, weight], ...]. Returns how many search words matched, and how well.
export function score(terms, fields) {
  let total = 0;
  let matched = 0;
  let strong = 0; // matches from words of 3 letters or more
  for (const term of terms) {
    let best = 0;
    for (const [list, weight] of fields) {
      for (const word of list) best = Math.max(best, wordScore(term, word) * weight);
    }
    if (best) matched += 1;
    if (best && term.length > 2) strong += 1;
    total += best;
  }
  return { matched, strong, total };
}

// Items that match every word. If there are none, "similar" ones that match some of them.
export function rank(items, terms, fieldsOf, limit) {
  if (!terms.length) return { hits: [], similar: false };
  const scored = items.map((item) => ({ item, ...score(terms, fieldsOf(item)) }));
  const exact = scored.filter((r) => r.matched === terms.length);
  // Very short words ("la") are too loose to suggest something on their own.
  const found = exact.length ? exact : scored.filter((r) => r.strong > 0);
  const hits = found
    .sort((a, b) => b.matched - a.matched || b.total - a.total)
    .slice(0, limit)
    .map((r) => r.item);
  return { hits, similar: !exact.length && hits.length > 0 };
}

export const pageFields = (p) => [[words(p.title), 10], [words(p.keywords), 6], [words(p.description), 3]];

export const postFields = (p) => [
  [words(p.title), 10],
  [words(p.category), 5],
  [words(p.author_name), 5],
  [words(p.excerpt), 3],
];
