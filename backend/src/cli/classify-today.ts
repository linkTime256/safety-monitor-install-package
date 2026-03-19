import { today, runCli } from "./_shared.js";
import { loadStringArray } from "../pipeline/config.js";
import { classifyCleanNews } from "../pipeline/classify.js";

runCli("classify:today", async () => {
  const date = today();
  const [industryTags, techTags, accidentTypes, keywords, riskKeywords, companies, scenarios] = await Promise.all([
    loadStringArray("industry_tags.json"),
    loadStringArray("tech_tags.json"),
    loadStringArray("accident_types.json"),
    loadStringArray("keywords.json"),
    loadStringArray("risk_keywords.json"),
    loadStringArray("companies.json"),
    loadStringArray("scenarios.json")
  ]);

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
    date
  );

  return { date, total: classified.length };
});
