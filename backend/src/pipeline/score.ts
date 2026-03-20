import { dataPath, dailyDataPath } from "../lib/paths.js";
import { readJsonFile, writeJsonFile } from "../lib/jsonStore.js";
import { countKeywordHits } from "../lib/text.js";
import type { ClassifiedNewsItem, RiskLevel, ScoredNewsItem, RelevanceLevel } from "../types.js";

export interface ScoreInputs {
  keywords: string[];
  riskKeywords: string[];
  techTags: string[];
  negativeKeywords: string[];
}

export async function scoreClassifiedNews(inputs: ScoreInputs, date: string) {
  const today = new Date().toISOString().slice(0, 10); // UTC
  const isTargetToday = date === today;
  const classified = await readJsonFile<ClassifiedNewsItem[]>(dailyDataPath(date, "classified_news.json"), []);
  const now = Date.now();

  const out: ScoredNewsItem[] = classified.map((n) => {
    const text = `${n.title}\n${n.contentText}\n${n.summary}`;
    const sourceScore = sourceWeight(n.sourceType);
    const recencyScore = recencyWeight(n.publishTime, now);

    const kwHits = countKeywordHits(text, inputs.keywords);
    const riskHits = countKeywordHits(text, inputs.riskKeywords);
    const techHits = countKeywordHits(text, inputs.techTags);
    const negativeKeywordsHit = hitList(text, inputs.negativeKeywords);

    const keywordScore = clamp(kwHits * 3, 0, 25);
    const riskScore = clamp(riskHits * 8, 0, 35);
    const techScore = clamp(techHits * 4, 0, 20);
    const noiseScore = clamp(negativeKeywordsHit.length * 12, 0, 60);

    const heatScore = clamp(Math.round(sourceScore + recencyScore + keywordScore + riskScore + techScore - noiseScore), 0, 100);
    const riskLevel: RiskLevel = riskHits >= 2 ? "high" : riskHits === 1 ? "medium" : "low";

    const relevance = analyzeRelevance(n, techHits);

    return {
      ...n,
      heatScore,
      noiseScore,
      negativeKeywordsHit,
      riskLevel,
      relevanceLevel: relevance.level,
      relevanceReason: relevance.reason,
      relatedCapabilities: relevance.capabilities
    };
  }).filter((n) => keepRelevantItem(n));

  out.sort((a, b) => b.heatScore - a.heatScore);
  await writeJsonFile(dailyDataPath(date, "scored_news.json"), out);
  if (isTargetToday) {
    await writeJsonFile(dataPath("scored_news.json"), out);
  }
  return out;
}

function sourceWeight(t: "policy" | "media" | "news") {
  if (t === "policy") return 30;
  if (t === "media") return 20;
  return 10;
}

function recencyWeight(publishTime: string | null, nowMs: number) {
  if (!publishTime) return 5;
  const ts = Date.parse(publishTime);
  if (Number.isNaN(ts)) return 5;
  const hours = Math.max(0, (nowMs - ts) / 36e5);
  if (hours <= 24) return 30;
  if (hours <= 72) return 20;
  if (hours <= 168) return 10;
  return 5;
}

function analyzeRelevance(n: ClassifiedNewsItem, techHits: number): { level: RelevanceLevel; reason: string; capabilities: string[] } {
  const strongKeyword = /智能安全帽|安全帽|PPE|Smart Helmet/i.test(`${n.title}\n${n.contentText}`);
  const capabilities = n.techTags.length ? n.techTags.slice(0, 6) : [];

  if (strongKeyword || techHits >= 2 || capabilities.length >= 2) {
    return {
      level: "high",
      reason: strongKeyword
        ? "内容直接提及智能安全帽/个体防护，适合作为产品与行业观点结合的选题。"
        : "涉及多项工业安全能力（定位/视频/AI等），可转化为解决方案型内容或销售借势点。",
      capabilities
    };
  }
  if (techHits === 1 || capabilities.length === 1 || n.primaryCategory === "事故") {
    return {
      level: "medium",
      reason: n.primaryCategory === "事故" ? "事故类信息具备强传播性，可用于风险教育与合规内容。" : "与工业安全能力存在一定关联，可作为补充素材。",
      capabilities
    };
  }
  return { level: "low", reason: "与智能安全帽/工业安全能力关联度较低。", capabilities };
}

function hitList(text: string, list: string[]) {
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const kw of list) {
    const needle = kw.trim().toLowerCase();
    if (!needle) continue;
    if (lower.includes(needle)) hits.push(kw);
  }
  return Array.from(new Set(hits));
}

function keepRelevantItem(item: ScoredNewsItem) {
  const hasBusinessSignals =
    item.techTags.length > 0 ||
    item.industryTags.length > 0 ||
    item.scenarios.length > 0 ||
    item.companies.length > 0 ||
    item.keywordsHit.length > 0 ||
    item.riskKeywordsHit.length > 0;

  const strongBusinessSignals =
    item.techTags.length >= 1 ||
    item.industryTags.length >= 1 ||
    item.scenarios.length >= 1 ||
    item.companies.length >= 1 ||
    item.riskKeywordsHit.length >= 1 ||
    item.keywordsHit.length >= 2;

  // Foreign subscriptions are usually noisier, so require stronger relevance.
  if (item.country !== "CN" && !strongBusinessSignals) return false;
  if (item.country !== "CN" && item.heatScore < 28) return false;

  if (item.negativeKeywordsHit.length >= 2 && !hasBusinessSignals) return false;
  if (item.noiseScore >= 24 && item.heatScore < 20) return false;
  return true;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
