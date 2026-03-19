import { runPipelineAll } from "../pipeline/runAll.js";

const argDate = process.argv.find((arg) => arg.startsWith("--date="))?.slice("--date=".length);
const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(argDate ?? "") ? argDate : undefined;

runPipelineAll(undefined, targetDate)
  .then((r) => {
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify(
        {
          ok: true,
          date: targetDate ?? r.report.date,
          totals: {
            raw: r.raw.length,
            clean: r.clean.length,
            classified: r.classified.length,
            scored: r.scored.length
          },
          report: r.report.date
        },
        null,
        2
      )
    );
  })
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exitCode = 1;
  });
