import express from "express";
import cors from "cors";
import { z } from "zod";
import { dataPath, dailyDir, dailyDataPath, reportDir, reportPath, workspaceRoot } from "./lib/paths.js";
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
  message: "等待执行",
  startedAt: null,
  finishedAt: null,
  lastReportDate: null,
  error: null
};

type NewsStage = "raw" | "clean" | "classified" | "scored";
type NewsItem = RawNewsItem | CleanNewsItem | ClassifiedNewsItem | ScoredNewsItem;

const newsStageSchema = z.enum(["raw", "clean", "classified", "scored"]);
const bundleCache = new Map<string, Promise<DailyBundle | null>>();
const newsItemsCache = new Map<string, Promise<NewsItem[]>>();

function getBundleCacheKey(date?: string) {
  return date ?? "__latest__";
}

function getNewsItemsCacheKey(stage: NewsStage, date?: string) {
  return `${date ?? "__latest__"}:${stage}`;
}

function clearNewsCache() {
  bundleCache.clear();
  newsItemsCache.clear();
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
  try {
    const entries = await fs.readdir(dailyDir, { withFileTypes: true });
    const dates = entries
      .filter((entry) => entry.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(entry.name))
      .map((entry) => entry.name)
      .sort()
      .reverse();
    res.json({ ok: true, dates });
  } catch {
    res.json({ ok: true, dates: [] });
  }
});

app.get("/api/pipeline/status", (_req, res) => {
  res.json({ ok: true, ...pipelineStatus });
});

app.post("/api/pipeline/start", async (_req, res) => {
  if (pipelineStatus.running) {
    return res.json({ ok: true, alreadyRunning: true, ...pipelineStatus });
  }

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
  })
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
  clearNewsCache();
  const result = await runPipelineAll((stage, progress, message) => {
    pipelineStatus.running = stage !== "completed";
    pipelineStatus.stage = stage;
    pipelineStatus.progress = progress;
    pipelineStatus.message = message;
    if (!pipelineStatus.startedAt) pipelineStatus.startedAt = new Date().toISOString();
  });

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
    const files = await fs.readdir(reportDir);
    const dates = files
      .filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file))
      .map((file) => file.replace(/\.json$/, ""))
      .sort()
      .reverse();
    res.json({ ok: true, dates });
  } catch {
    res.json({ ok: true, dates: [] });
  }
});

app.get("/api/reports/:date", async (req, res) => {
  const format = z.enum(["json", "md", "html"]).catch("json").parse(req.query.format);
  const filePath = reportPath(`${req.params.date}.${format === "json" ? "json" : format}`);
  try {
    const text = await fs.readFile(filePath, "utf-8");
    if (format === "json") return res.type("application/json").send(text);
    if (format === "html") return res.type("text/html; charset=utf-8").send(text);
    return res.type("text/markdown; charset=utf-8").send(text);
  } catch {
    return res.status(404).json({ ok: false, error: "NOT_FOUND" });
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
