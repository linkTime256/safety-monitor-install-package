# 安全行业情报系统安装包说明

本安装包已整理当前对话中形成的核心资料，包括：

## docs 文档
- `system-overview.md`：系统功能总览与模块说明
- `safety-industry-monitor-prd.md`：产品说明文档
- `safety-industry-monitor-use-cases.md`：系统使用场景，重点覆盖运营人员
- `safety-industry-content-engine-design.md`：运营自动化内容引擎设计

## data 配置
- `sources.json`：数据抓取源
- `industry_tags.json`：行业标签库
- `tech_tags.json`：技术标签库
- `accident_types.json`：事故类型库
- `keywords.json`：行业关键词库
- `risk_keywords.json`：高风险关键词库
- `companies.json`：行业公司库
- `scenarios.json`：行业场景库

## 推荐目录
```text
safety-monitor
│
├─ docs
├─ data
├─ crawler
├─ analyzer
├─ report
└─ web
```

## 推荐使用方式
将 `docs` 和 `data` 目录直接拷贝到你的项目中，然后在 Cursor 中引用：

```text
根据 docs 中的 PRD、功能总览、使用场景和内容引擎设计，
结合 data 中的 JSON 配置，
生成一个本地运行、JSON存储、无数据库的安全行业情报系统。
前端：Vue3 + Vite + Element Plus
后端：Node.js + TypeScript
```

## 已生成的可运行项目

本目录已按上述说明生成一个 **本地运行 / JSON 存储 / 无数据库** 的 MVP 项目：

```text
.
├─ backend/          # Node.js + TypeScript：API + 流水线（抓取→日报）
├─ web/              # Vue3 + Vite + Element Plus：仪表盘/热点/日报
├─ report/           # 生成的日报输出（md/html/json）
├─ data/             # 你的配置与数据（sources/tags/keywords 等）
└─ docs/             # 需求与设计文档
```

## 运行环境

- Node.js：建议 18+（已内置 fetch 与现代 ESM 支持）
- 包管理器：npm

## 一键安装

在项目根目录执行：

```bash
npm run install:all
```

## 本地开发启动

1) 启动后端（默认 `http://localhost:5174`）：

```bash
npm run dev:backend
```

2) 启动前端（默认 `http://localhost:5173`）：

```bash
npm run dev:web
```

然后在前端左侧点击 **“运行流水线（抓取→日报）”**，即可生成：

- `data/raw_news.json`
- `data/clean_news.json`
- `data/classified_news.json`
- `data/scored_news.json`
- `report/YYYY-MM-DD.md` / `.html` / `.json`

## 命令行直接跑流水线

```bash
npm run pipeline:run
```

仅生成今日日报（基于当前 `data/scored_news.json`）：

```bash
npm run report:today
```
