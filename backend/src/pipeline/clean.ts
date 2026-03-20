import { dataPath, dailyDataPath } from "../lib/paths.js";
import { readJsonFile, writeJsonFile } from "../lib/jsonStore.js";
import { stripHtml, summarize } from "../lib/text.js";
import type { CleanNewsItem, RawNewsItem } from "../types.js";

export async function cleanRawNewsToCleanNews(date: string) {
  const today = new Date().toISOString().slice(0, 10); // UTC
  const isTargetToday = date === today;
  const raw = await readJsonFile<RawNewsItem[]>(dailyDataPath(date, "raw_news.json"), []);
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();

  const out: CleanNewsItem[] = [];
  for (const item of raw) {
    const urlKey = item.url?.trim();
    const titleKey = item.title.trim();
    if (urlKey && seenUrl.has(urlKey)) continue;
    if (seenTitle.has(titleKey)) continue;
    if (urlKey) seenUrl.add(urlKey);
    seenTitle.add(titleKey);

    const contentText = stripHtml(item.content ?? "");
    out.push({
      ...item,
      contentText,
      summary: summarize(contentText)
    });
  }

  await writeJsonFile(dailyDataPath(date, "clean_news.json"), out);
  if (isTargetToday) {
    await writeJsonFile(dataPath("clean_news.json"), out);
  }
  return out;
}

