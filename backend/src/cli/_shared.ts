export function today() {
  return new Date().toISOString().slice(0, 10);
}

export async function runCli(task: string, run: () => Promise<unknown>) {
  try {
    const result = await run();
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ ok: true, task, result }, null, 2));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exitCode = 1;
  }
}
