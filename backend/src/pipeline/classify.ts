import { dataPath, dailyDataPath } from "../lib/paths.js";
import { readJsonFile, writeJsonFile } from "../lib/jsonStore.js";
import type { CleanNewsItem, ClassifiedNewsItem, PrimaryCategory } from "../types.js";

export interface ClassifyDictionaries {
  industryTags: string[];
  techTags: string[];
  accidentTypes: string[];
  keywords: string[];
  riskKeywords: string[];
  companies: string[];
  scenarios: string[];
}

export async function classifyCleanNews(dict: ClassifyDictionaries, date: string) {
  const today = new Date().toISOString().slice(0, 10); // UTC
  const isTargetToday = date === today;
  const clean = await readJsonFile<CleanNewsItem[]>(dailyDataPath(date, "clean_news.json"), []);
  const out: ClassifiedNewsItem[] = clean.map((n) => {
    const text = `${n.title}\n${n.contentText}\n${n.summary}`.toLowerCase();
    const industryTags = hitList(text, dict.industryTags);
    const techTags = hitList(text, dict.techTags);
    const accidentTypes = hitList(text, dict.accidentTypes);
    const companies = hitList(text, dict.companies);
    const scenarios = hitList(text, dict.scenarios);
    const keywordsHit = hitList(text, dict.keywords);
    const riskKeywordsHit = hitList(text, dict.riskKeywords);

    const primaryCategory = guessPrimaryCategory(n, {
      techTags,
      accidentTypes,
      riskKeywordsHit,
      companies
    });

    return {
      ...n,
      primaryCategory,
      industryTags,
      techTags,
      scenarios,
      companies,
      accidentTypes,
      keywordsHit,
      riskKeywordsHit
    };
  });

  await writeJsonFile(dailyDataPath(date, "classified_news.json"), out);
  if (isTargetToday) {
    await writeJsonFile(dataPath("classified_news.json"), out);
  }
  return out;
}

function hitList(textLower: string, list: string[]) {
  const hits: string[] = [];
  for (const kw of list) {
    const k = kw.trim();
    if (!k) continue;
    if (textLower.includes(k.toLowerCase())) hits.push(k);
  }
  return uniq(hits);
}

function uniq<T>(arr: T[]) {
  return Array.from(new Set(arr));
}

function guessPrimaryCategory(
  n: CleanNewsItem,
  signals: {
    techTags: string[];
    accidentTypes: string[];
    riskKeywordsHit: string[];
    companies: string[];
  }
): PrimaryCategory {
  const title = n.title;
  const text = `${n.title}\n${n.contentText}\n${n.summary}`;

  if (signals.riskKeywordsHit.length || signals.accidentTypes.length) return "事故";
  if (n.sourceType === "policy" || /条例|办法|通知|意见|规定|标准|公告|指南/.test(title)) return "政策";
  if (signals.techTags.length || /AI|智能|算法|定位|北斗|UWB|RTK|5G|视频|边缘计算/i.test(text)) return "技术";
  if (signals.companies.length) return "企业";
  if (/产品|发布|上市|新品|解决方案/.test(title)) return "产品";
  if (/市场|融资|合作|签约|订单|招标/.test(title)) return "市场";
  return "其他";
}

