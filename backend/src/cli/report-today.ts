import { generateDailyReport } from "../pipeline/report.js";

const today = new Date().toISOString().slice(0, 10);

generateDailyReport(today)
  .then((r) => {
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ ok: true, date: r.date }, null, 2));
  })
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exitCode = 1;
  });

