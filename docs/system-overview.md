# 安全行业情报系统功能总览
Safety Industry Monitor - System Overview

版本：V1.0  
定位：个人本地运行的安全行业情报与内容辅助系统  
适用对象：智能安全帽企业、内容运营人员、新媒体运营、市场人员、销售、行业研究人员

---

# 一、系统定位

该系统是一个面向 **安全行业 / 智能安全帽 / 工业安全场景** 的本地情报工具，核心能力包括：

- 自动抓取行业热点
- 自动识别事故、政策、技术趋势
- 自动分类、打标签、评分
- 自动生成行业简报
- 自动辅助运营选题与销售传播

系统运行特点：

- 本地运行
- 无需数据库
- 采用 JSON 文件存储
- 可配合 AI 编码工具生成与扩展
- 适合个人或小团队启动

---

# 二、系统核心模块

## 1. 数据采集模块

作用：

- 从安全行业网站抓取新闻、政策、技术动态
- 支持国内外网站、行业媒体、政府网站、新闻网站

输入：

- `data/config/sources.json`

输出：

- `data/raw_news.json`

抓取字段：

- 标题
- 正文
- 发布时间
- 来源
- 原文链接

---

## 2. 数据清洗模块

作用：

- 清洗抓取后的原始内容
- 提取正文、去重、统一结构

处理内容：

- 去 HTML 标签
- 删除广告或无效内容
- 正文提取
- 摘要生成
- 标题去重
- 内容去重
- 时间格式统一

输出：

- `data/clean_news.json`

---

## 3. 分类与标签模块

作用：

- 自动为新闻打行业标签、技术标签、事故标签
- 支持后续筛选、统计、日报输出

依赖配置：

- `data/config/industry_tags.json`
- `data/config/tech_tags.json`
- `data/config/accident_types.json`
- `data/config/keywords.json`

输出：

- `data/classified_news.json`

一级分类建议：

- 事故
- 政策
- 技术
- 企业
- 产品
- 市场

---

## 4. 热点评分模块

作用：

- 判断一条新闻值不值得看
- 自动筛选高优先级内容

依赖配置：

- `data/config/keywords.json`
- `data/config/risk_keywords.json`

评分依据：

- 来源权重
- 时效权重
- 行业相关性
- 风险关键词
- 技术关键词

输出：

- `data/scored_news.json`

新增字段建议：

- `heatScore`
- `riskLevel`

---

## 5. 热点分析模块

作用：

- 判断新闻与智能安全帽、工业安全能力的关联程度
- 给出运营和销售可用的分析结果

分析输出建议：

- `relevanceLevel`
- `relevanceReason`
- `relatedCapabilities`

可识别能力：

- 人员定位
- 视频回传
- AI识别
- 电子围栏
- 轨迹回放
- 跌倒检测
- 防爆
- 夜视

---

## 6. 日报生成模块

作用：

- 每日自动汇总行业情报
- 输出适合运营和管理层查看的日报

输出文件：

- `data/report/YYYY-MM-DD.md`
- `data/report/YYYY-MM-DD.html`

日报结构建议：

- 今日重大事故
- 今日政策动态
- 今日技术趋势
- 今日国际动态
- 今日内容选题
- 今日销售借势点

---

## 7. Web 界面模块

建议页面：

### 仪表盘
- 今日抓取数量
- 今日热点数量
- 分类占比
- 关键词云

### 热点列表
- 标题
- 分类
- 来源
- 发布时间
- 热度
- 标签

### 热点详情
- 标题
- 摘要
- 原文
- 标签
- 热度
- 关联分析

### 日报中心
- 历史日报
- 导出 Markdown / HTML

---

## 8. 运营自动化内容引擎

作用：

- 自动将行业热点转成内容选题
- 为公众号、抖音、视频号、销售朋友圈提供素材

可生成内容：

- 公众号标题
- 公众号文章方向
- 抖音封面文案
- 短视频选题
- 视频脚本结构
- 销售传播话术

---

# 三、运营人员重点使用场景

## 1. 每日找选题

运营每天可以通过系统查看：

- 哪些事故值得写
- 哪些政策值得解读
- 哪些技术趋势值得做品牌内容

典型输出：

- 今日热点
- 今日可写选题
- 今日行业观点

---

## 2. 公众号内容策划

系统可以帮助运营从热点新闻中快速抽取：

- 事故背景
- 行业问题
- 对应解决思路

再进一步形成：

- 公众号标题
- 文章框架
- 金句方向

---

## 3. 短视频选题

系统可识别：

- 强事故类内容
- 强场景类内容
- 强技术类内容

从而生成：

- 抖音封面标题
- 一级标题 / 二级标题
- 口播方向
- 视频脚本结构

---

## 4. 销售借势传播

系统可将热点转换为：

- 客户沟通话术
- 朋友圈文案
- 行业趋势摘要

---

# 四、JSON 配置文件说明

## 1. `data/config/sources.json`
抓取源配置。用于定义要抓取的网站列表。

## 2. `data/config/industry_tags.json`
行业标签库。用于识别新闻属于哪个行业。

## 3. `data/config/tech_tags.json`
技术标签库。用于识别涉及的技术能力。

## 4. `data/config/accident_types.json`
事故类型库。用于识别事故类别。

## 5. `data/config/keywords.json`
通用行业关键词库。用于分类、匹配、评分。

## 6. `data/config/risk_keywords.json`
风险关键词库。用于识别重大事故与高风险内容。

## 7. `data/config/companies.json`
行业公司库。用于识别竞品、伙伴、品牌动态。

## 8. `data/config/scenarios.json`
场景库。用于识别应用场景，如煤矿、化工、隧道、应急救援。

---

# 五、推荐目录结构

```text
safety-monitor
│
├─ docs
│   ├─ system-overview.md
│   ├─ safety-industry-monitor-prd.md
│   ├─ safety-industry-monitor-use-cases.md
│   └─ safety-industry-content-engine-design.md
│
├─ data
│   ├─ config/sources.json
│   ├─ config/industry_tags.json
│   ├─ config/tech_tags.json
│   ├─ config/accident_types.json
│   ├─ config/keywords.json
│   ├─ config/risk_keywords.json
│   ├─ config/companies.json
│   └─ config/scenarios.json
│
├─ crawler
├─ analyzer
├─ data/report
└─ web
```

---

# 六、推荐启动顺序

1. 先读取 `data/config/sources.json`
2. 抓取新闻并生成 `raw_news.json`
3. 清洗内容，生成 `clean_news.json`
4. 根据标签库和关键词库做分类
5. 根据风险词和关键词做热点评分
6. 生成日报
7. 输出给 Web 页面和运营使用

---

# 七、系统价值总结

该系统的价值不只是“爬新闻”，而是形成一个安全行业的轻量情报平台：

- 对运营：提高选题效率
- 对市场：强化品牌内容能力
- 对销售：提供借势沟通素材
- 对管理：建立行业趋势观察能力
