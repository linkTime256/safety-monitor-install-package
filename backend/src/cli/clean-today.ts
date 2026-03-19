import { today, runCli } from "./_shared.js";
import { cleanRawNewsToCleanNews } from "../pipeline/clean.js";

runCli("clean:today", async () => {
  const date = today();
  const clean = await cleanRawNewsToCleanNews(date);
  return { date, total: clean.length };
});
