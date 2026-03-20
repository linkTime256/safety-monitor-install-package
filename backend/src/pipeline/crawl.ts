import Parser from "rss-parser";
import iconv from "iconv-lite";
import { dataPath, dailyDataPath } from "../lib/paths.js";
import { readJsonFile, writeJsonFile } from "../lib/jsonStore.js";
import { stableId } from "../lib/id.js";
import { mergeById } from "../lib/merge.js";
import type { RawNewsItem, SourceConfig } from "../types.js";

const parser = new Parser();
const HOT_LINK_PATTERN =
  /(news|xwzx|zx|alism|dongtai|article|detail|doc|show|list|zixun|xinwen|20\d{2}[/-]\d{1,2}[/-]\d{1,2})/i;

type HomePageLink = {
  title: string;
  url: string;
  publishTime: string | null;
};

export async function crawlToRawNews(sources: SourceConfig[], date: string) {
  const nowIso = new Date().toISOString();
  const today = new Date().toISOString().slice(0, 10); // UTC: matches ISO date slice
  const isTargetToday = date === today;

  const matchesTargetDate = (item: RawNewsItem) => {
    // 没有发布时间时：只允许落在“今天”的桶里，避免历史回填时混入最新抓取内容
    if (!item.publishTime) return isTargetToday;
    return item.publishTime.slice(0, 10) === date; // publishTime 本身是 toISOString()，因此是 UTC 归属
  };

  const items: RawNewsItem[] = [];

  for (const src of sources) {
    const [feedItems, pageItems] = await Promise.all([tryFetchFeedItems(src), tryFetchHomePageLinks(src)]);

    for (const it of feedItems.slice(0, 12)) {
      const url = normalizeUrl(it.link ?? src.url, src.url);
      const title = (it.title ?? "").trim() || `${src.name} 更新`;
      const content = (it.contentSnippet ?? it.content ?? "").toString();
      const publishTime = normalizePublishTime(it.isoDate ?? it.pubDate ?? null);
      items.push({
        id: stableId([src.name, url, title]),
        title,
        content,
        publishTime,
        source: src.name,
        sourceType: src.type,
        country: src.country,
        url,
        fetchedAt: nowIso
      });
    }

    for (const it of pageItems.slice(0, 12)) {
      items.push({
        id: stableId([src.name, it.url, it.title]),
        title: it.title,
        content: `Official/web crawl update: ${src.name}`,
        publishTime: it.publishTime,
        source: src.name,
        sourceType: src.type,
        country: src.country,
        url: it.url,
        fetchedAt: nowIso
      });
    }
  }

  const dayPath = dailyDataPath(date, "raw_news.json");
  const existingAll = await readJsonFile<RawNewsItem[]>(dayPath, []);
  const existing = existingAll.filter((x) => !isDemoItem(x) && matchesTargetDate(x));
  const incoming = items.filter(matchesTargetDate);

  const merged = mergeById(existing, incoming, (prev, next) => {
    return (prev.title !== next.title || prev.content !== next.content || prev.url !== next.url) && next.fetchedAt >= prev.fetchedAt;
  });

  await writeJsonFile(dayPath, merged);
  if (isTargetToday) {
    // 仅当跑“今天”时更新 latest 文件，避免历史 date 重跑污染今日看板
    await writeJsonFile(dataPath("raw_news.json"), merged);
  }
  return merged;
}

function isDemoItem(x: RawNewsItem) {
  return (x.url?.includes("/demo/") ?? false) || x.title.startsWith("【演示】");
}

async function tryFetchFeedItems(src: SourceConfig) {
  if (!src.feedUrl) return [];
  try {
    const feed = await withTimeout(parser.parseURL(src.feedUrl), 7000);
    return feed.items ?? [];
  } catch {
    return [];
  }
}

async function tryFetchHomePageLinks(src: SourceConfig) {
  let html = "";
  try {
    const res = await withTimeout(fetch(src.url, { redirect: "follow" }), 8000);
    html = await decodeResponseText(res);
  } catch {
    return [] as HomePageLink[];
  }

  const linkRegex = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const host = safeHost(src.url);
  const candidates: Array<HomePageLink & { score: number }> = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null = null;

  while ((match = linkRegex.exec(html))) {
    const href = (match[1] ?? "").trim();
    const titleRaw = (match[2] ?? "").replace(/<[^>]+>/g, " ");
    const title = decodeHtml(titleRaw).replace(/\s+/g, " ").trim();
    if (!href || !title) continue;
    if (title.length < 4 || title.length > 120) continue;
    if (/^(javascript:|mailto:|tel:)/i.test(href)) continue;

    const url = normalizeUrl(href, src.url);
    if (!/^https?:\/\//i.test(url)) continue;

    const key = `${url}|${title}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (host && safeHost(url) && safeHost(url) !== host) continue;

    const score = scoreLink(title, url);
    if (score <= 0) continue;

    candidates.push({ title, url, publishTime: extractPublishTime(url, title), score });
  }

  const classTitles = extractTitlesByClass(html, "m2ndtl_t", src.url);
  for (const item of classTitles) {
    const key = `${item.url}|${item.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({
      title: item.title,
      url: item.url,
      publishTime: extractPublishTime(item.url, item.title),
      score: scoreLink(item.title, item.url) + 2
    });
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 16)
    .map(({ title, url, publishTime }) => ({ title, url, publishTime }));
}

async function decodeResponseText(res: Response) {
  const ab = await res.arrayBuffer();
  const bytes = new Uint8Array(ab);
  const headerType = res.headers.get("content-type") ?? "";
  const headerCharset = extractCharset(headerType);

  if (headerCharset) {
    const decoded = tryDecode(bytes, headerCharset);
    if (decoded) return decoded;
  }

  const utf8Text = tryDecode(bytes, "utf-8");
  if (utf8Text) {
    const metaCharset = extractCharset(utf8Text);
    if (metaCharset && !metaCharset.toLowerCase().includes("utf")) {
      const reDecoded = tryDecode(bytes, metaCharset);
      if (reDecoded) return reDecoded;
    }
    return utf8Text;
  }

  return new TextDecoder().decode(bytes);
}

function extractCharset(text: string) {
  const m = text.match(/charset\s*=\s*["']?([\w-]+)/i);
  return m?.[1] ?? null;
}

function tryDecode(bytes: Uint8Array, charset: string) {
  const normalized = charset.toLowerCase();
  try {
    return new TextDecoder(normalized).decode(bytes);
  } catch {
    try {
      if (normalized.includes("gbk") || normalized.includes("gb2312") || normalized.includes("gb18030")) {
        return iconv.decode(Buffer.from(bytes), "gbk");
      }
      return iconv.decode(Buffer.from(bytes), normalized);
    } catch {
      return null;
    }
  }
}

function extractTitlesByClass(html: string, className: string, baseUrl: string) {
  const out: Array<{ title: string; url: string }> = [];
  const re = new RegExp(`<[^>]*class=[\\"'][^\\"']*${className}[^\\"']*[\\"'][^>]*>([\\s\\S]*?)<\\/[^>]+>`, "gi");
  let m: RegExpExecArray | null = null;
  while ((m = re.exec(html))) {
    const title = decodeHtml((m[1] ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
    if (!title || title.length < 4) continue;
    const around = html.slice(Math.max(0, (m.index ?? 0) - 600), Math.min(html.length, (m.index ?? 0) + 600));
    const hrefMatch = around.match(/href\s*=\s*["']([^"'#]+)["']/i);
    const url = normalizeUrl(hrefMatch?.[1] ?? baseUrl, baseUrl);
    out.push({ title, url });
  }
  return out;
}

function normalizeUrl(url: string, baseUrl: string) {
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return baseUrl;
  }
}

function normalizePublishTime(value: string | null) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function extractPublishTime(url: string, title: string): string | null {
  const target = `${url} ${title}`;
  const m = target.match(/(20\d{2})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!m) return null;
  const y = Number(m[1]);
  const mon = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(Date.UTC(y, mon - 1, day, 0, 0, 0));
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function decodeHtml(input: string) {
  const basic = input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
  return decodeNumericEntities(basic);
}

function decodeNumericEntities(input: string) {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_m, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function safeHost(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

function scoreLink(title: string, url: string) {
  const t = title.toLowerCase();
  const u = url.toLowerCase();
  let score = 0;
  if (HOT_LINK_PATTERN.test(t)) score += 2;
  if (HOT_LINK_PATTERN.test(u)) score += 3;
  if (/(\/20\d{2}\/\d{1,2}\/\d{1,2}\/)|(\d{4}[-/]\d{1,2}[-/]\d{1,2})/.test(u)) score += 2;
  if (/(新闻|动态|资讯|公告|案例|发布|升级|新品|解决方案)/.test(title)) score += 2;
  if (/(登录|招聘|隐私|条款|联系我们|关于我们)/.test(title)) score -= 3;
  return score;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let t: NodeJS.Timeout | undefined;
  const timeout = new Promise<T>((_resolve, reject) => {
    t = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([p, timeout]).finally(() => {
    if (t) clearTimeout(t);
  }) as Promise<T>;
}
