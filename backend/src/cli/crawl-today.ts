import { today, runCli } from "./_shared.js";
import { loadSources } from "../pipeline/config.js";
import { crawlToRawNews } from "../pipeline/crawl.js";

runCli("crawl:today", async () => {
  const date = today();
  const sources = await loadSources();
  const raw = await crawlToRawNews(sources, date);
  return { date, total: raw.length };
});
