import { loadSources, loadStringArray } from "./config.js";
import { crawlToRawNews } from "./crawl.js";
import { cleanRawNewsToCleanNews } from "./clean.js";
import { classifyCleanNews } from "./classify.js";
import { scoreClassifiedNews } from "./score.js";
import { generateDailyReport } from "./report.js";

export async function runPipelineAll() {
  const sources = await loadSources();

  const [industryTags, techTags, accidentTypes, keywords, riskKeywords, companies, scenarios] = await Promise.all([
    loadStringArray("industry_tags.json"),
    loadStringArray("tech_tags.json"),
    loadStringArray("accident_types.json"),
    loadStringArray("keywords.json"),
    loadStringArray("risk_keywords.json"),
    loadStringArray("companies.json"),
    loadStringArray("scenarios.json")
  ]);

  const today = new Date().toISOString().slice(0, 10);

  const raw = await crawlToRawNews(sources, today);
  const clean = await cleanRawNewsToCleanNews(today);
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
    today
  );
  const scored = await scoreClassifiedNews({ keywords, riskKeywords, techTags }, today);

  const report = await generateDailyReport(today);

  return { raw, clean, classified, scored, report };
}

