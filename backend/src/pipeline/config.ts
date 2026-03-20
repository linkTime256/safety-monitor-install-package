import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { dataPath } from "../lib/paths.js";
import { readJsonFile } from "../lib/jsonStore.js";
import type { SourceConfig } from "../types.js";

const sourceSchema = z.object({
  name: z.string(),
  type: z.enum(["policy", "media", "news"]),
  url: z.string().url(),
  country: z.string(),
  feedUrl: z.string().url().optional()
});

export async function loadSources(): Promise<SourceConfig[]> {
  const configFile = dataPath(path.join("config", "sources.json"));
  const legacyFile = dataPath("sources.json");
  const fileToRead = (await fileExists(configFile)) ? configFile : legacyFile;
  const raw = await readJsonFile<unknown>(fileToRead, []);
  const arr = z.array(sourceSchema).safeParse(raw);
  if (!arr.success) return [];
  return arr.data;
}

export async function loadStringArray(filename: string): Promise<string[]> {
  const configFile = dataPath(path.join("config", filename));
  const legacyFile = dataPath(filename);
  const fileToRead = (await fileExists(configFile)) ? configFile : legacyFile;
  const raw = await readJsonFile<unknown>(fileToRead, []);
  const arr = z.array(z.string()).safeParse(raw);
  if (!arr.success) return [];
  return arr.data;
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

