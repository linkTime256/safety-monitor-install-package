import fs from "node:fs/promises";
import { dataPath, dailyDataPath, reportDir, reportPath } from "../lib/paths.js";
import { ensureDir, readJsonFile, writeJsonFile } from "../lib/jsonStore.js";
import { summarize } from "../lib/text.js";
import type { DailyReport, RawNewsItem, CleanNewsItem, ClassifiedNewsItem, ScoredNewsItem } from "../types.js";

export async function generateDailyReport(date: string) {
  const scored = await readJsonFile<ScoredNewsItem[]>(dailyDataPath(date, "scored_news.json"), []);
  const raw = await readJsonFile<RawNewsItem[]>(dailyDataPath(date, "raw_news.json"), []);
  const clean = await readJsonFile<CleanNewsItem[]>(dailyDataPath(date, "clean_news.json"), []);
  const classified = await readJsonFile<ClassifiedNewsItem[]>(dailyDataPath(date, "classified_news.json"), []);

  const byCategory = (cat: string) => scored.filter((n) => n.primaryCategory === cat);
  const isInternational = (n: ScoredNewsItem) => n.country && n.country.toUpperCase() !== "CN";

  const topAccidents = byCategory("事故").slice(0, 10);
  const topPolicies = byCategory("政策").slice(0, 10);
  const topTech = byCategory("技术").slice(0, 10);
  const topIntl = scored.filter(isInternational).slice(0, 10);

  const contentIdeas = scored.slice(0, 8).map((n) => {
    const core = summarize(n.summary || n.contentText || n.title, 60);
    const wechatTitles = [
      `${n.riskLevel === "high" ? "重大警示" : "行业观察"}：${n.title}`,
      `从「${n.title}」看安全监管的三大变化`,
      `为什么说这条热点，正好解释了智能安全帽的价值？`
    ];
    const shortVideoTopics = [
      `1分钟看懂：${n.title}`,
      `真实案例：${core}`,
      `高危行业为什么必须强化巡检与作业监管？`
    ];
    const salesCopy = [
      `今天的行业热点：${n.title}。这类风险在现场通常来自「人员、流程、环境」三方面，建议用定位/视频/电子围栏/AI识别做闭环。`,
      `分享一条安全行业信息：${core}。如需我们给出适配的现场解决思路，可以基于你们场景（矿山/化工/工地）快速对齐。`
    ];
    const scriptOutline = [
      `开场：一句话概括热点（${n.title}）`,
      "中段：风险点拆解（人员/设备/流程/环境）",
      "结尾：可落地的技术与管理动作（巡检、定位、视频、电子围栏、应急）"
    ];
    return { newsId: n.id, title: n.title, wechatTitles, shortVideoTopics, salesCopy, scriptOutline };
  });

  const report: DailyReport = {
    date,
    generatedAt: new Date().toISOString(),
    totals: { raw: raw.length, clean: clean.length, classified: classified.length, scored: scored.length },
    top: { accidents: topAccidents, policies: topPolicies, tech: topTech, international: topIntl },
    contentIdeas
  };

  await ensureDir(reportDir);
  await writeJsonFile(reportPath(`${date}.json`), report);
  await fs.writeFile(reportPath(`${date}.md`), renderMarkdown(report), "utf-8");
  await fs.writeFile(reportPath(`${date}.html`), renderHtml(report), "utf-8");
  return report;
}

function renderMarkdown(r: DailyReport) {
  const lines: string[] = [];
  lines.push(`# 今日安全行业热点`);
  lines.push(`- 日期：${r.date}`);
  lines.push(`- 生成时间：${r.generatedAt}`);
  lines.push(`- 数据量：raw ${r.totals.raw} / clean ${r.totals.clean} / classified ${r.totals.classified} / scored ${r.totals.scored}`);
  lines.push("");

  lines.push(`## 一 今日重大事故`);
  lines.push(...renderNewsList(r.top.accidents));
  lines.push("");

  lines.push(`## 二 今日政策动态`);
  lines.push(...renderNewsList(r.top.policies));
  lines.push("");

  lines.push(`## 三 技术趋势`);
  lines.push(...renderNewsList(r.top.tech));
  lines.push("");

  lines.push(`## 四 国际安全动态`);
  lines.push(...renderNewsList(r.top.international));
  lines.push("");

  lines.push(`## 五 内容选题（运营自动化）`);
  for (const idea of r.contentIdeas) {
    lines.push(`### ${idea.title}`);
    lines.push(`- 公众号标题：${idea.wechatTitles.join(" / ")}`);
    lines.push(`- 短视频选题：${idea.shortVideoTopics.join(" / ")}`);
    lines.push(`- 销售话术：`);
    for (const s of idea.salesCopy) lines.push(`  - ${s}`);
    lines.push(`- 脚本结构：`);
    for (const s of idea.scriptOutline) lines.push(`  - ${s}`);
    lines.push("");
  }
  return lines.join("\n");
}

function renderNewsList(list: DailyReport["top"]["accidents"]) {
  if (!list.length) return ["- （暂无）"];
  return list.map((n) => {
    const tags = [...n.industryTags, ...n.techTags, ...n.accidentTypes].slice(0, 6).join(" / ");
    const summary = summarize(n.summary || n.contentText || "", 100);
    return `- [${n.heatScore}分][${n.primaryCategory}] ${n.title}（${n.source}）\n  - 时间：${n.publishTime ?? "未知"}\n  - 标签：${tags || "—"}\n  - 摘要：${summary || "—"}\n  - 链接：${n.url}`;
  });
}

function renderHtml(r: DailyReport) {
  const md = escapeHtml(renderMarkdown(r));
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>安全行业日报 ${r.date}</title>
    <style>
      body{font-family: ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,"Noto Sans","Microsoft YaHei"; line-height:1.6; padding:24px; max-width: 980px; margin:0 auto;}
      pre{white-space:pre-wrap; word-break:break-word; background:#f6f8fa; padding:16px; border-radius:10px;}
      h1,h2,h3{margin: 20px 0 8px;}
    </style>
  </head>
  <body>
    <h1>安全行业日报 ${r.date}</h1>
    <pre>${md}</pre>
  </body>
</html>`;
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

