import { loadSources, loadStringArray } from "./config.js";
import { crawlToRawNews } from "./crawl.js";
import { cleanRawNewsToCleanNews } from "./clean.js";
import { classifyCleanNews } from "./classify.js";
import { scoreClassifiedNews } from "./score.js";
import { generateDailyReport } from "./report.js";
import { writeDailyBundle } from "./bundle.js";

export type PipelineStage =
  | "idle"
  | "crawling"
  | "cleaning"
  | "classifying"
  | "scoring"
  | "bundling"
  | "reporting"
  | "completed"
  | "failed";

export async function runPipelineAll(
  onProgress?: (stage: PipelineStage, percent: number, message: string) => void,
  targetDate?: string
) {
  const sources = await loadSources();

  const [industryTags, techTags, accidentTypes, keywords, riskKeywords, companies, scenarios, negativeKeywords] = await Promise.all([
    loadStringArray("industry_tags.json"),
    loadStringArray("tech_tags.json"),
    loadStringArray("accident_types.json"),
    loadStringArray("keywords.json"),
    loadStringArray("risk_keywords.json"),
    loadStringArray("companies.json"),
    loadStringArray("scenarios.json"),
    loadStringArray("negative_keywords.json")
  ]);

  const runDate = targetDate ?? new Date().toISOString().slice(0, 10);

  onProgress?.("crawling", 10, "开始抓取订阅源");
  const raw = await crawlToRawNews(sources, runDate);

  onProgress?.("cleaning", 30, "清洗原始数据");
  const clean = await cleanRawNewsToCleanNews(runDate);

  onProgress?.("classifying", 50, "分类并打标签");
  const classified = await classifyCleanNews(
    {
      industryTags,
      techTags,
      accidentTypes,
      keywords,
      riskKeywords,
      companies,
      scenarios
    },
    runDate
  );

  onProgress?.("scoring", 70, "评分并执行降噪过滤");
  const scored = await scoreClassifiedNews({ keywords, riskKeywords, techTags, negativeKeywords }, runDate);

  onProgress?.("bundling", 85, "整合当天数据文件");
  const bundle = await writeDailyBundle(runDate);

  onProgress?.("reporting", 95, "生成日报文件");
  const report = await generateDailyReport(runDate);

  onProgress?.("completed", 100, "流水线执行完成");
  return { raw, clean, classified, scored, bundle, report };
}
