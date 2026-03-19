export type SourceType = "policy" | "media" | "news";

export interface SourceConfig {
  name: string;
  type: SourceType;
  url: string;
  country: string;
  // 可选：如你后续补充 RSS/Feed，这里会自动利用
  feedUrl?: string;
}

export interface RawNewsItem {
  id: string;
  title: string;
  content: string;
  publishTime: string | null;
  source: string;
  sourceType: SourceType;
  country: string;
  url: string;
  fetchedAt: string;
}

export interface CleanNewsItem extends RawNewsItem {
  contentText: string;
  summary: string;
}

export type PrimaryCategory = "事故" | "政策" | "技术" | "企业" | "产品" | "市场" | "其他";

export interface ClassifiedNewsItem extends CleanNewsItem {
  primaryCategory: PrimaryCategory;
  industryTags: string[];
  techTags: string[];
  scenarios: string[];
  companies: string[];
  accidentTypes: string[];
  keywordsHit: string[];
  riskKeywordsHit: string[];
}

export type RiskLevel = "low" | "medium" | "high";
export type RelevanceLevel = "low" | "medium" | "high";

export interface ScoredNewsItem extends ClassifiedNewsItem {
  heatScore: number; // 0-100
  noiseScore: number;
  negativeKeywordsHit: string[];
  riskLevel: RiskLevel;
  relevanceLevel: RelevanceLevel;
  relevanceReason: string;
  relatedCapabilities: string[];
}

export interface DailyReport {
  date: string; // YYYY-MM-DD
  generatedAt: string;
  totals: {
    raw: number;
    clean: number;
    classified: number;
    scored: number;
  };
  top: {
    accidents: ScoredNewsItem[];
    policies: ScoredNewsItem[];
    tech: ScoredNewsItem[];
    international: ScoredNewsItem[];
  };
  contentIdeas: Array<{
    newsId: string;
    title: string;
    wechatTitles: string[];
    shortVideoTopics: string[];
    salesCopy: string[];
    scriptOutline: string[];
  }>;
}
