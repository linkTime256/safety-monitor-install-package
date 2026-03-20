import { dataPath, dailyDataPath } from "../lib/paths.js";
import { readJsonFile, writeJsonFile } from "../lib/jsonStore.js";
import type { ClassifiedNewsItem, CleanNewsItem, RawNewsItem, ScoredNewsItem } from "../types.js";

export interface DailyBundle {
  date: string;
  generatedAt: string;
  raw: RawNewsItem[];
  clean: CleanNewsItem[];
  classified: ClassifiedNewsItem[];
  scored: ScoredNewsItem[];
}

export async function writeDailyBundle(date: string) {
  const today = new Date().toISOString().slice(0, 10); // UTC
  const isTargetToday = date === today;
  const [raw, clean, classified, scored] = await Promise.all([
    readJsonFile<RawNewsItem[]>(dailyDataPath(date, "raw_news.json"), []),
    readJsonFile<CleanNewsItem[]>(dailyDataPath(date, "clean_news.json"), []),
    readJsonFile<ClassifiedNewsItem[]>(dailyDataPath(date, "classified_news.json"), []),
    readJsonFile<ScoredNewsItem[]>(dailyDataPath(date, "scored_news.json"), [])
  ]);

  const bundle: DailyBundle = {
    date,
    generatedAt: new Date().toISOString(),
    raw,
    clean,
    classified,
    scored
  };

  await writeJsonFile(dailyDataPath(date, "daily_bundle.json"), bundle);
  if (isTargetToday) {
    await writeJsonFile(dataPath("daily_bundle.json"), bundle);
  }
  return bundle;
}
