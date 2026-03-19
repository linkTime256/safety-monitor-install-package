import { today, runCli } from "./_shared.js";
import { loadStringArray } from "../pipeline/config.js";
import { scoreClassifiedNews } from "../pipeline/score.js";

runCli("score:today", async () => {
  const date = today();
  const [keywords, riskKeywords, techTags, negativeKeywords] = await Promise.all([
    loadStringArray("keywords.json"),
    loadStringArray("risk_keywords.json"),
    loadStringArray("tech_tags.json"),
    loadStringArray("negative_keywords.json")
  ]);

  const scored = await scoreClassifiedNews({ keywords, riskKeywords, techTags, negativeKeywords }, date);
  return { date, total: scored.length };
});
