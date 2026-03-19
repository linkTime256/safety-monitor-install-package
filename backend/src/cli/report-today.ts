import { generateDailyReport } from "../pipeline/report.js";
import { today, runCli } from "./_shared.js";

runCli("report:today", async () => {
  const date = today();
  const report = await generateDailyReport(date);
  return { date: report.date };
});
