import fs from "node:fs/promises";
import path from "node:path";

export async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

export async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const normalized = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
    return JSON.parse(normalized) as T;
  } catch (e: unknown) {
    if (isNotFound(e)) return fallback;
    throw e;
  }
}

export async function writeJsonFile<T>(filePath: string, value: T) {
  await ensureDir(path.dirname(filePath));
  const text = JSON.stringify(value, null, 2);
  await fs.writeFile(filePath, text, "utf-8");
}

function isNotFound(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as any).code === "ENOENT";
}
