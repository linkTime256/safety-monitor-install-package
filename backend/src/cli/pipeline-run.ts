import { runPipelineAll } from "../pipeline/runAll.js";

runPipelineAll()
  .then((r) => {
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify(
        {
          ok: true,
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

