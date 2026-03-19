import { today, runCli } from "./_shared.js";
import { loadStringArray } from "../pipeline/config.js";
import { scoreClassifiedNews } from "../pipeline/score.js";

runCli("score:today", async () => {
  const date = today();
  const [keywords, riskKeywords, techTags] = await Promise.all([
    loadStringArray("keywords.json"),
    loadStringArray("risk_keywords.json"),
    loadStringArray("tech_tags.json")
  ]);

  const scored = await scoreClassifiedNews({ keywords, riskKeywords, techTags }, date);
  return { date, total: scored.length };
});
