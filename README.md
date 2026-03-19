# Safety Monitor Install Package

一个本地运行、JSON 存储、无数据库的安全行业情报监测系统。

技术栈：

- 后端：Node.js + TypeScript + Express
- 前端：Vue 3 + Vite + Element Plus
- 存储：本地 `data/` 和 `report/` 目录中的 JSON / Markdown / HTML 文件

## 目录结构

```text
.
|- backend/   # API、抓取、清洗、分类、评分、日报生成
|- web/       # 前端页面
|- data/      # 数据源配置、标签词库、流水线输出
|- report/    # 每日日报输出
|- docs/      # PRD、设计文档、系统说明
|- scripts/   # 根目录辅助脚本
```

## 环境要求

- Node.js 18 及以上
- npm 9 及以上

## 安装依赖

在项目根目录执行：

```bash
npm run install:all
```

## 端口配置

默认端口：

- 前端：`5173`
- 后端：`5174`

当前项目已经支持通过环境变量修改端口。

PowerShell 示例：

```powershell
$env:FRONTEND_PORT=5175
$env:BACKEND_PORT=7001
npm run dev
```

根目录 `npm run dev` 会优先尝试你指定的端口；如果端口被占用，会自动寻找新的可用端口，并保证前后端不会撞到同一个端口。

如果你只想单独启动前端，也可以指定它代理到哪个后端：

```powershell
$env:FRONTEND_PORT=5175
$env:API_PROXY_TARGET="http://localhost:7001"
npm run dev:web
```

示例配置文件：

- `backend/.env.example`
- `web/.env.example`

## 启动方式

### 1. 一键启动前后端开发环境

```bash
npm run dev
```

这个命令会并行启动：

- 后端开发服务
- 前端 Vite 开发服务

默认访问地址：

- 前端：[http://localhost:5173](http://localhost:5173)
- 后端健康检查：[http://localhost:5174/api/health](http://localhost:5174/api/health)

### 2. 只启动后端

```bash
npm run dev:backend
```

适合：

- 单独调试 API
- 单独跑流水线
- 前端由其他人或其他机器启动

### 3. 只启动前端

```bash
npm run dev:web
```

适合：

- 只调界面
- 对接已经运行中的后端

说明：

- 单独执行 `npm run dev:web` 时，前端端口使用严格模式
- 如果指定端口已被占用，命令会直接报错，避免误占后端端口

### 4. 构建生产文件

```bash
npm run build
```

构建结果：

- 后端输出到 `backend/dist/`
- 前端输出到 `web/dist/`

### 5. 启动构建后的后端服务

```bash
npm run start
```

后端会优先提供 API；如果存在 `web/dist/`，也会同时托管前端静态文件。

## 数据流水线说明

当前流水线按以下阶段工作：

1. 抓取：从 `data/sources.json` 的 RSS/Feed 源抓取原始新闻
2. 清洗：去重、提取正文文本、生成摘要
3. 分类：打行业标签、技术标签、事故类型、企业、场景等
4. 评分：根据时效性、来源、关键词、风险词、技术词进行热度评分
5. 日报：输出 JSON / Markdown / HTML 日报

默认输出位置：

- `data/raw_news.json`
- `data/clean_news.json`
- `data/classified_news.json`
- `data/scored_news.json`
- `data/daily/YYYY-MM-DD/`
- `report/YYYY-MM-DD.json`
- `report/YYYY-MM-DD.md`
- `report/YYYY-MM-DD.html`

## 命令行使用方式

### 1. 只爬取数据

```bash
npm run pipeline:crawl
```

输出：

- `data/raw_news.json`
- `data/daily/YYYY-MM-DD/raw_news.json`

### 2. 清洗数据

```bash
npm run pipeline:clean
```

前提：

- 已存在当天的 `raw_news.json`

### 3. 分类数据

```bash
npm run pipeline:classify
```

前提：

- 已存在当天的 `clean_news.json`

### 4. 评分分析

```bash
npm run pipeline:score
```

前提：

- 已存在当天的 `classified_news.json`

### 5. 只生成今日日报

```bash
npm run report:today
```

前提：

- 已存在当天的 `scored_news.json`

### 6. 一键执行完整流水线

```bash
npm run pipeline:run
```

这个命令会依次执行：

- 抓取
- 清洗
- 分类
- 评分
- 生成日报

最适合：

- 每日手动跑一次
- 接自动化任务
- 演示完整链路

## 前端中的一键操作

启动前后端后，打开前端页面，可以通过界面触发完整流水线运行。后端会调用完整处理流程并刷新当天数据。

## 常见场景

### 只想看页面

```bash
npm run dev
```

然后访问前端页面。

### 只想更新当天数据并生成日报

```bash
npm run pipeline:run
```

### 已经有 `scored_news.json`，只想重新生成日报

```bash
npm run report:today
```

### 想逐阶段排查问题

```bash
npm run pipeline:crawl
npm run pipeline:clean
npm run pipeline:classify
npm run pipeline:score
npm run report:today
```

## 核心配置文件

- `data/sources.json`：抓取源配置
- `data/industry_tags.json`：行业标签
- `data/tech_tags.json`：技术标签
- `data/accident_types.json`：事故类型
- `data/keywords.json`：通用关键词
- `data/risk_keywords.json`：风险关键词
- `data/companies.json`：企业词库
- `data/scenarios.json`：场景词库

## 文档

- [system-overview.md](E:\code\safety-monitor-install-package\docs\system-overview.md)
- [safety-industry-monitor-prd.md](E:\code\safety-monitor-install-package\docs\safety-industry-monitor-prd.md)
- [safety-industry-monitor-use-cases.md](E:\code\safety-monitor-install-package\docs\safety-industry-monitor-use-cases.md)
- [safety-industry-content-engine-design.md](E:\code\safety-monitor-install-package\docs\safety-industry-content-engine-design.md)
