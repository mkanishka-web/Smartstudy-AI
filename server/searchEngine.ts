import type { PdfPage, SearchSourceMatch } from "../src/types/study.ts";

const STOP_WORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
  "any", "are", "aren", "as", "at", "be", "because", "been", "before", "being",
  "below", "between", "both", "but", "by", "can", "could", "did", "do", "does",
  "doing", "don", "down", "during", "each", "few", "for", "from", "further",
  "had", "has", "have", "having", "he", "her", "here", "hers", "herself", "him",
  "himself", "his", "how", "i", "if", "in", "into", "is", "it", "its", "itself",
  "just", "me", "more", "most", "my", "myself", "no", "nor", "not", "now", "of",
  "off", "on", "once", "only", "or", "other", "our", "ours", "ourselves", "out",
  "over", "own", "same", "she", "should", "so", "some", "such", "than", "that",
  "the", "their", "theirs", "them", "themselves", "then", "there", "these",
  "they", "this", "those", "through", "to", "too", "under", "until", "up",
  "very", "was", "we", "were", "what", "when", "where", "which", "while", "who",
  "whom", "why", "will", "with", "would", "you", "your", "yours", "yourself",
  "yourselves", "explain", "define", "describe", "discuss", "write", "notes",
  "short", "long", "answer", "question", "what", "difference", "list"
]);

function normalizeToken(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 4) return token.slice(0, -3) + "y";
  if (token.endsWith("ing") && token.length > 5) return token.slice(0, -3);
  if (token.endsWith("ed") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && token.length > 3) {
    return token.slice(0, -1);
  }
  return token;
}

export function tokenize(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9]{2,}/g) ?? [];
  const tokens: string[] = [];
  for (const raw of matches) {
    if (STOP_WORDS.has(raw)) continue;
    const norm = normalizeToken(raw);
    if (norm.length >= 2 && !STOP_WORDS.has(norm)) {
      tokens.push(norm);
    }
  }
  return tokens;
}

function buildExcerpt(pageText: string, rawQueryTerms: string[]): string {
  if (!pageText) return "";
  const lower = pageText.toLowerCase();
  let firstIdx = -1;

  for (const term of rawQueryTerms) {
    const idx = lower.indexOf(term.toLowerCase());
    if (idx !== -1 && (firstIdx === -1 || idx < firstIdx)) {
      firstIdx = idx;
    }
  }

  if (firstIdx === -1) {
    return pageText.slice(0, 280).trim() + (pageText.length > 280 ? "..." : "");
  }

  const start = Math.max(0, firstIdx - 90);
  const end = Math.min(pageText.length, firstIdx + 230);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < pageText.length ? "..." : "";
  return `${prefix}${pageText.slice(start, end).trim()}${suffix}`;
}

export function searchPagesTfIdf(
  query: string,
  pages: PdfPage[],
  topK = 5,
  minScore = 0.025
): SearchSourceMatch[] {
  const nonEmptyPages = pages.filter((p) => p.text.trim().length > 0);
  if (nonEmptyPages.length === 0) return [];

  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const rawTerms = (query.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []).filter(
    (t) => !STOP_WORDS.has(t)
  );

  // Tokenize each page and compute document frequency
  const docTokensList = nonEmptyPages.map((page) => ({
    page,
    tokens: tokenize(page.text),
  }));

  const df = new Map<string, number>();
  for (const doc of docTokensList) {
    const unique = new Set(doc.tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const totalDocs = docTokensList.length;
  const idf = (term: string): number => {
    const freq = df.get(term) ?? 0;
    return Math.log((totalDocs + 1) / (freq + 1)) + 1;
  };

  // Query TF-IDF vector
  const qTf = new Map<string, number>();
  for (const t of queryTokens) {
    qTf.set(t, (qTf.get(t) ?? 0) + 1);
  }

  const qVec = new Map<string, number>();
  let qNormSq = 0;
  for (const [term, count] of qTf.entries()) {
    const weight = (1 + Math.log(count)) * idf(term);
    qVec.set(term, weight);
    qNormSq += weight * weight;
  }
  const qNorm = Math.sqrt(qNormSq);
  if (qNorm === 0) return [];

  const results: SearchSourceMatch[] = [];

  for (const { page, tokens } of docTokensList) {
    if (tokens.length === 0) continue;

    const dTf = new Map<string, number>();
    for (const t of tokens) {
      dTf.set(t, (dTf.get(t) ?? 0) + 1);
    }

    let dot = 0;
    let dNormSq = 0;
    const matched = new Set<string>();

    for (const [term, count] of dTf.entries()) {
      const weight = (1 + Math.log(count)) * idf(term);
      dNormSq += weight * weight;
      const qWeight = qVec.get(term);
      if (qWeight !== undefined) {
        dot += weight * qWeight;
        matched.add(term);
      }
    }

    const dNorm = Math.sqrt(dNormSq);
    if (dNorm === 0) continue;

    const cosineSimilarity = dot / (qNorm * dNorm);
    if (cosineSimilarity >= minScore && matched.size > 0) {
      results.push({
        pageNumber: page.pageNumber,
        similarityScore: Number(cosineSimilarity.toFixed(4)),
        matchedTerms: Array.from(matched),
        excerpt: buildExcerpt(page.text, rawTerms.length > 0 ? rawTerms : Array.from(matched)),
      });
    }
  }

  results.sort((a, b) => b.similarityScore - a.similarityScore);
  return results.slice(0, topK);
}
