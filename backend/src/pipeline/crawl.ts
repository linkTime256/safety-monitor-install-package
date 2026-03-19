import Parser from "rss-parser";
import { dataPath, dailyDataPath } from "../lib/paths.js";
import { readJsonFile, writeJsonFile } from "../lib/jsonStore.js";
import { stableId } from "../lib/id.js";
import { mergeById } from "../lib/merge.js";
import type { RawNewsItem, SourceConfig } from "../types.js";

const parser = new Parser();

export async function crawlToRawNews(sources: SourceConfig[], date: string) {
  const nowIso = new Date().toISOString();
  const items: RawNewsItem[] = [];

  for (const src of sources) {
    // 严格模式：如果没有明确 feedUrl，就直接跳过（避免误判 /rss 等路径）
    if (!src.feedUrl) continue;
    const feedItems = await tryFetchFeedItems(src);
    if (feedItems.length) {
      for (const it of feedItems.slice(0, 8)) {
        const url = it.link ?? src.url;
        const title = (it.title ?? "").trim() || `${src.name} 更新`;
        const content = (it.contentSnippet ?? it.content ?? "").toString();
        const publishTime = it.isoDate ?? it.pubDate ?? null;
        items.push({
          id: stableId([src.name, url, title]),
          title,
          content,
          publishTime: publishTime ? new Date(publishTime).toISOString() : null,
          source: src.name,
          sourceType: src.type,
          country: src.country,
          url,
          fetchedAt: nowIso
        });
      }
    }
    // 严格模式：抓不到 RSS/Feed 就不产出（只保留真实抓到的）
  }

  const dayPath = dailyDataPath(date, "raw_news.json");
  const existingAll = await readJsonFile<RawNewsItem[]>(dayPath, []);
  const existing = existingAll.filter((x) => !isDemoItem(x));
  const merged = mergeById(existing, items, (prev, next) => {
    // 内容有变化则覆盖；否则保留旧记录（例如你手工改过字段）
    return (prev.title !== next.title || prev.content !== next.content || prev.url !== next.url) && next.fetchedAt >= prev.fetchedAt;
  });
  await writeJsonFile(dayPath, merged);

  // 同步一份“最新”（默认查询/前端默认读取）
  await writeJsonFile(dataPath("raw_news.json"), merged);
  return merged;
}

function isDemoItem(x: RawNewsItem) {
  return (x.url?.includes("/demo/") ?? false) || x.title.startsWith("【演示】");
}

async function tryFetchFeedItems(src: SourceConfig) {
  const candidates = [
    src.feedUrl
  ].filter(Boolean) as string[];

  for (const url of candidates) {
    try {
      const feed = await withTimeout(parser.parseURL(url), 6000);
      if (feed.items?.length) return feed.items;
    } catch {
      // ignore and try next
    }
  }
  return [];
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

