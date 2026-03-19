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
  const raw = await readJsonFile<unknown>(dataPath("sources.json"), []);
  const arr = z.array(sourceSchema).safeParse(raw);
  if (!arr.success) return [];
  return arr.data;
}

export async function loadStringArray(filename: string): Promise<string[]> {
  const raw = await readJsonFile<unknown>(dataPath(filename), []);
  const arr = z.array(z.string()).safeParse(raw);
  if (!arr.success) return [];
  return arr.data;
}

