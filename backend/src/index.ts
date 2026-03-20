import express from "express";
import cors from "cors";
import { z } from "zod";
import {
  dataPath,
  dailyDir,
  dailyDataPath,
  reportDir,
  reportPath,
  legacyReportDir,
  legacyReportPath,
  workspaceRoot
} from "./lib/paths.js";
import { readJsonFile } from "./lib/jsonStore.js";
import { runPipelineAll, type PipelineStage } from "./pipeline/runAll.js";
import type { CleanNewsItem, ClassifiedNewsItem, RawNewsItem, ScoredNewsItem } from "./types.js";
import type { DailyBundle } from "./pipeline/bundle.js";
import fs from "node:fs/promises";
import path from "node:path";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

type PipelineStatus = {
  running: boolean;
  stage: PipelineStage;
  progress: number;
  message: string;
  startedAt: string | null;
  finishedAt: string | null;
  lastReportDate: string | null;
  error: string | null;
};

const pipelineStatus: PipelineStatus = {
  running: false,
  stage: "idle",
  progress: 0,
  message: "绛夊緟鎵ц",
  startedAt: null,
  finishedAt: null,
  lastReportDate: null,
  error: null
};

type NewsStage = "raw" | "clean" | "classified" | "scored";
type NewsItem = RawNewsItem | CleanNewsItem | ClassifiedNewsItem | ScoredNewsItem;
type DateCount = { date: string; count: number };
type StatsSummaryResponse = {
  ok: true;
  generatedAt: string;
  month: {
    year: number;
    month: number;
    label: string;
    totalScored: number;
    daysWithData: number;
    averagePerDay: number;
    maxDay: DateCount | null;
    byDate: DateCount[];
  };
  week: {
    isoYear: number;
    isoWeek: number;
    label: string;
    dateFrom: string;
    dateTo: string;
    totalScored: number;
    daysWithData: number;
    byDate: DateCount[];
  };
  today: {
    date: string;
    totalScored: number;
  };
};

const newsStageSchema = z.enum(["raw", "clean", "classified", "scored"]);
const bundleCache = new Map<string, Promise<DailyBundle | null>>();
const newsItemsCache = new Map<string, Promise<NewsItem[]>>();
let statsSummaryCache: { expiresAt: number; promise: Promise<StatsSummaryResponse> } | null = null;
const competitorSourceHints = ["梅安森", "安科耐特", "润得", "cqmas", "equiinet", "runde"];

function getBundleCacheKey(date?: string) {
  return date ?? "__latest__";
}

function getNewsItemsCacheKey(stage: NewsStage, date?: string) {
  return `${date ?? "__latest__"}:${stage}`;
}

function clearNewsCache() {
  bundleCache.clear();
  newsItemsCache.clear();
  statsSummaryCache = null;
}

async function readBundle(date?: string) {
  const cacheKey = getBundleCacheKey(date);
  const cached = bundleCache.get(cacheKey);
  if (cached) return cached;

  const loadPromise = (async () => {
    const bundlePath = date ? dailyDataPath(date, "daily_bundle.json") : dataPath("daily_bundle.json");
    const bundle = await readJsonFile<DailyBundle | null>(bundlePath, null);
    return bundle;
  })();

  bundleCache.set(cacheKey, loadPromise);
  return loadPromise;
}

function getBundleItems(bundle: DailyBundle, stage: NewsStage): NewsItem[] {
  switch (stage) {
    case "raw":
      return bundle.raw;
    case "clean":
      return bundle.clean;
    case "classified":
      return bundle.classified;
    case "scored":
      return bundle.scored;
  }
}

function getStageFilename(stage: NewsStage) {
  switch (stage) {
    case "raw":
      return "raw_news.json";
    case "clean":
      return "clean_news.json";
    case "classified":
      return "classified_news.json";
    case "scored":
      return "scored_news.json";
  }
}

async function readNewsItems(stage: NewsStage, date?: string) {
  const cacheKey = getNewsItemsCacheKey(stage, date);
  const cached = newsItemsCache.get(cacheKey);
  if (cached) return cached;

  const loadPromise = (async () => {
    const bundle = await readBundle(date);
    if (bundle) return getBundleItems(bundle, stage);

    const filePath = date ? dailyDataPath(date, getStageFilename(stage)) : dataPath(getStageFilename(stage));
    return readJsonFile<NewsItem[]>(filePath, []);
  })();

  newsItemsCache.set(cacheKey, loadPromise);
  return loadPromise;
}

async function readAvailableDailyDates() {
  try {
    const entries = await fs.readdir(dailyDir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(entry.name))
      .map((entry) => entry.name)
      .sort()
      .reverse();
  } catch {
    return [] as string[];
  }
}

function formatDate(date: Date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getIsoWeek(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  const day = copy.getDay() || 7;
  copy.setDate(copy.getDate() + 4 - day);
  const yearStart = new Date(copy.getFullYear(), 0, 1);
  const week = Math.ceil(((copy.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: copy.getFullYear(), week };
}

function getWeekStartMonday(date: Date) {
  const day = date.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + offset);
  return start;
}

async function buildStatsSummary(): Promise<StatsSummaryResponse> {
  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth() + 1;
  const todayDate = formatDate(now);
  const daysInMonth = new Date(thisYear, thisMonth, 0).getDate();
  const monthPrefix = `${thisYear}-${`${thisMonth}`.padStart(2, "0")}-`;
  const weekStart = getWeekStartMonday(now);
  const weekEnd = addDays(weekStart, 6);
  const weekFrom = formatDate(weekStart);
  const weekTo = formatDate(weekEnd);
  const weekInfo = getIsoWeek(now);

  const dates = await readAvailableDailyDates();
  const dateCounts = new Map<string, number>();

  for (const date of dates) {
    const scored = await readNewsItems("scored", date);
    dateCounts.set(date, scored.length);
  }

  const monthRows: DateCount[] = [];
  let monthTotal = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${thisYear}-${`${thisMonth}`.padStart(2, "0")}-${`${day}`.padStart(2, "0")}`;
    const count = dateCounts.get(date) ?? 0;
    monthRows.push({ date, count });
    monthTotal += count;
  }

  const maxDay = monthRows.reduce<DateCount | null>((best, row) => {
    if (!best || row.count > best.count) return row;
    return best;
  }, null);

  const weekRows: DateCount[] = [];
  let weekTotal = 0;
  for (let i = 0; i < 7; i++) {
    const date = formatDate(addDays(weekStart, i));
    const count = dateCounts.get(date) ?? 0;
    weekRows.push({ date, count });
    weekTotal += count;
  }

  const monthDays = monthRows.filter((row) => row.count > 0).length;
  const weekDays = weekRows.filter((row) => row.count > 0).length;
  const todayTotal = dateCounts.get(todayDate) ?? 0;

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    month: {
      year: thisYear,
      month: thisMonth,
      label: `${thisYear}-${`${thisMonth}`.padStart(2, "0")}`,
      totalScored: monthTotal,
      daysWithData: monthDays,
      averagePerDay: monthDays ? Math.round((monthTotal / monthDays) * 10) / 10 : 0,
      maxDay,
      byDate: monthRows
    },
    week: {
      isoYear: weekInfo.year,
      isoWeek: weekInfo.week,
      label: `ISO ${weekInfo.year}-W${weekInfo.week}`,
      dateFrom: weekFrom,
      dateTo: weekTo,
      totalScored: weekTotal,
      daysWithData: weekDays,
      byDate: weekRows
    },
    today: {
      date: todayDate,
      totalScored: todayTotal
    }
  };
}

async function getStatsSummaryCached() {
  const now = Date.now();
  if (statsSummaryCache && statsSummaryCache.expiresAt > now) {
    return statsSummaryCache.promise;
  }
  const promise = buildStatsSummary();
  statsSummaryCache = { expiresAt: now + 30_000, promise };
  return promise;
}

function parseDateValue(value: string | null) {
  if (!value) return Number.NEGATIVE_INFINITY;
  const t = Date.parse(value);
  return Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t;
}

function isCompetitorItem(item: RawNewsItem) {
  const source = item.source.toLowerCase();
  const url = item.url.toLowerCase();
  return competitorSourceHints.some((hint) => source.includes(hint.toLowerCase()) || url.includes(hint.toLowerCase()));
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, root: workspaceRoot });
});

app.get("/api/news", async (req, res) => {
  const stage = newsStageSchema.catch("scored").parse(req.query.stage);
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().parse(req.query.date);
  const items = await readNewsItems(stage, date);
  res.json({ ok: true, stage, items });
});

app.get("/api/dates", async (_req, res) => {
  const dates = await readAvailableDailyDates();
  res.json({ ok: true, dates });
});

app.get("/api/stats/summary", async (_req, res) => {
  const summary = await getStatsSummaryCached();
  res.json(summary);
});

app.get("/api/competitors", async (req, res) => {
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().parse(req.query.date);
  const limit = z.coerce.number().int().min(1).max(500).catch(200).parse(req.query.limit);
  const rawItems = (await readNewsItems("raw", date)) as RawNewsItem[];

  const items = rawItems
    .filter((item) => isCompetitorItem(item))
    .sort((a, b) => {
      const bt = Math.max(parseDateValue(b.publishTime), parseDateValue(b.fetchedAt));
      const at = Math.max(parseDateValue(a.publishTime), parseDateValue(a.fetchedAt));
      return bt - at;
    });

  res.json({ ok: true, total: items.length, items: items.slice(0, limit) });
});

app.get("/api/pipeline/status", (_req, res) => {
  res.json({ ok: true, ...pipelineStatus });
});

app.post("/api/pipeline/start", async (_req, res) => {
  if (pipelineStatus.running) {
    return res.json({ ok: true, alreadyRunning: true, ...pipelineStatus });
  }

  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().parse(_req.body?.date);

  clearNewsCache();
  pipelineStatus.running = true;
  pipelineStatus.stage = "crawling";
  pipelineStatus.progress = 5;
  pipelineStatus.message = "准备开始抓取";
  pipelineStatus.startedAt = new Date().toISOString();
  pipelineStatus.finishedAt = null;
  pipelineStatus.error = null;

  void runPipelineAll((stage, progress, message) => {
    pipelineStatus.stage = stage;
    pipelineStatus.progress = progress;
    pipelineStatus.message = message;
  }, date)
    .then((result) => {
      clearNewsCache();
      pipelineStatus.running = false;
      pipelineStatus.stage = "completed";
      pipelineStatus.progress = 100;
      pipelineStatus.message = "流水线执行完成";
      pipelineStatus.finishedAt = new Date().toISOString();
      pipelineStatus.lastReportDate = result.report.date;
    })
    .catch((error: unknown) => {
      clearNewsCache();
      pipelineStatus.running = false;
      pipelineStatus.stage = "failed";
      pipelineStatus.message = "流水线执行失败";
      pipelineStatus.finishedAt = new Date().toISOString();
      pipelineStatus.error = error instanceof Error ? error.message : String(error);
    });

  return res.json({ ok: true, started: true, ...pipelineStatus });
});

app.post("/api/pipeline/run", async (_req, res) => {
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().parse(_req.body?.date);

  clearNewsCache();
  const result = await runPipelineAll((stage, progress, message) => {
    pipelineStatus.running = stage !== "completed";
    pipelineStatus.stage = stage;
    pipelineStatus.progress = progress;
    pipelineStatus.message = message;
    if (!pipelineStatus.startedAt) pipelineStatus.startedAt = new Date().toISOString();
  }, date);

  clearNewsCache();
  pipelineStatus.running = false;
  pipelineStatus.stage = "completed";
  pipelineStatus.progress = 100;
  pipelineStatus.message = "流水线执行完成";
  pipelineStatus.finishedAt = new Date().toISOString();
  pipelineStatus.lastReportDate = result.report.date;
  pipelineStatus.error = null;

  res.json({
    ok: true,
    totals: {
      raw: result.raw.length,
      clean: result.clean.length,
      classified: result.classified.length,
      scored: result.scored.length
    },
    report: result.report.date
  });
});

app.get("/api/reports", async (_req, res) => {
  try {
    const listDates = async (dir: string) => {
      try {
        const files = await fs.readdir(dir);
        return files
          .filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file))
          .map((file) => file.replace(/\.json$/, ""))
          .sort()
          .reverse();
      } catch {
        return [] as string[];
      }
    };

    const [newDates, legacyDates] = await Promise.all([listDates(reportDir), listDates(legacyReportDir)]);
    const dates = Array.from(new Set([...newDates, ...legacyDates])).sort().reverse();
    res.json({ ok: true, dates });
  } catch {
    res.json({ ok: true, dates: [] });
  }
});

app.get("/api/reports/:date", async (req, res) => {
  const format = z.enum(["json", "md", "html"]).catch("json").parse(req.query.format);
  const ext = format === "json" ? "json" : format;
  const filename = `${req.params.date}.${ext}`;

  const trySend = async (filePath: string) => {
    const text = await fs.readFile(filePath, "utf-8");
    if (format === "json") return res.type("application/json").send(text);
    if (format === "html") return res.type("text/html; charset=utf-8").send(text);
    return res.type("text/markdown; charset=utf-8").send(text);
  };

  try {
    await trySend(reportPath(filename));
  } catch {
    try {
      await trySend(legacyReportPath(filename));
    } catch {
      return res.status(404).json({ ok: false, error: "NOT_FOUND" });
    }
  }
});

const webDistDir = path.join(workspaceRoot, "web", "dist");
app.use("/", express.static(webDistDir));

app.get("*", async (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  if (req.method !== "GET") return next();
  try {
    const indexHtml = path.join(webDistDir, "index.html");
    await fs.access(indexHtml);
    return res.type("text/html; charset=utf-8").send(await fs.readFile(indexHtml, "utf-8"));
  } catch {
    return next();
  }
});

const port = Number(process.env.BACKEND_PORT ?? process.env.PORT ?? 5174);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`backend listening on http://localhost:${port}`);
});

