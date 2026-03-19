import express from "express";
import cors from "cors";
import { z } from "zod";
import { dataPath, dailyDir, dailyDataPath, reportDir, reportPath, workspaceRoot } from "./lib/paths.js";
import { readJsonFile } from "./lib/jsonStore.js";
import { runPipelineAll } from "./pipeline/runAll.js";
import type { CleanNewsItem, ClassifiedNewsItem, RawNewsItem, ScoredNewsItem } from "./types.js";
import fs from "node:fs/promises";
import path from "node:path";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, root: workspaceRoot });
});

app.get("/api/news", async (req, res) => {
  const stage = z.enum(["raw", "clean", "classified", "scored"]).catch("scored").parse(req.query.stage);
  const date = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .parse(req.query.date);
  const file =
    stage === "raw"
      ? "raw_news.json"
      : stage === "clean"
        ? "clean_news.json"
        : stage === "classified"
          ? "classified_news.json"
          : "scored_news.json";
  const p = date ? dailyDataPath(date, file) : dataPath(file);
  const list = await readJsonFile<Array<RawNewsItem | CleanNewsItem | ClassifiedNewsItem | ScoredNewsItem>>(p, []);
  res.json({ ok: true, stage, items: list });
});

app.get("/api/dates", async (_req, res) => {
  try {
    const entries = await fs.readdir(dailyDir, { withFileTypes: true });
    const dates = entries
      .filter((e) => e.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(e.name))
      .map((e) => e.name)
      .sort()
      .reverse();
    res.json({ ok: true, dates });
  } catch {
    res.json({ ok: true, dates: [] });
  }
});

app.post("/api/pipeline/run", async (_req, res) => {
  const result = await runPipelineAll();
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
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .map((f) => f.replace(/\.json$/, ""))
      .sort()
      .reverse();
    res.json({ ok: true, dates });
  } catch {
    res.json({ ok: true, dates: [] });
  }
});

app.get("/api/reports/:date", async (req, res) => {
  const date = req.params.date;
  const format = z.enum(["json", "md", "html"]).catch("json").parse(req.query.format);
  const filePath = reportPath(`${date}.${format === "json" ? "json" : format}`);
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
