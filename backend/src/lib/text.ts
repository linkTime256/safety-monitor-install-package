export function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function summarize(text: string, maxLen = 180) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= maxLen) return t;
  return t.slice(0, maxLen).trimEnd() + "…";
}

export function countKeywordHits(text: string, keywords: string[]) {
  const lower = text.toLowerCase();
  let hits = 0;
  for (const kw of keywords) {
    if (!kw) continue;
    const k = kw.toLowerCase();
    if (lower.includes(k)) hits += 1;
  }
  return hits;
}

