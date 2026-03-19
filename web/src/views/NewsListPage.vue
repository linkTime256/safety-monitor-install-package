<template>
  <el-card>
    <template #header>
      <div class="header">
        <div>
          <div class="title">热点列表</div>
          <div class="sub">默认读取 <code>data/scored_news.json</code>，支持分类按钮筛选和风险筛选</div>
        </div>
        <div class="actions">
          <el-date-picker
            v-model="selectedDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择日期"
            style="width: 150px"
            :disabled="loading"
          />
          <el-input v-model="q" placeholder="搜索标题/摘要/正文" clearable style="width: 260px" />
          <el-select v-model="risk" placeholder="风险" clearable style="width: 120px">
            <el-option label="high" value="high" />
            <el-option label="medium" value="medium" />
            <el-option label="low" value="low" />
          </el-select>
        </div>
      </div>
    </template>

    <div class="category-bar">
      <el-button size="small" :type="category === null ? 'primary' : 'default'" @click="category = null">
        全部 {{ items.length }}
      </el-button>
      <el-button
        v-for="entry in categoryRows"
        :key="entry.category"
        size="small"
        :type="category === entry.category ? 'primary' : 'default'"
        @click="category = entry.category"
      >
        {{ entry.category }} {{ entry.count }}
      </el-button>
    </div>

    <el-table :data="filtered" size="small" style="width: 100%" v-loading="loading">
      <el-table-column label="热度" width="78">
        <template #default="{ row }">
          <el-tag :type="row.heatScore >= 80 ? 'danger' : row.heatScore >= 70 ? 'warning' : 'info'">
            {{ row.heatScore }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="primaryCategory" label="分类" width="80" />
      <el-table-column label="标题">
        <template #default="{ row }">
          <div class="title-row">
            <el-link v-if="row.url" :href="row.url" target="_blank" type="primary" :underline="false">{{ row.title }}</el-link>
            <span v-else>{{ row.title }}</span>
            <el-link v-if="row.url" :href="row.url" target="_blank" :underline="false" class="open-link">原文</el-link>
          </div>
          <div class="meta">
            {{ row.source }} · {{ row.publishTime ?? "未知时间" }} · 风险
            <el-tag size="small" effect="plain" :type="row.riskLevel === 'high' ? 'danger' : row.riskLevel === 'medium' ? 'warning' : 'info'">
              {{ row.riskLevel }}
            </el-tag>
            <el-tag v-if="row.negativeKeywordsHit.length" size="small" effect="plain" type="danger">
              降噪 {{ row.negativeKeywordsHit.length }}
            </el-tag>
          </div>
          <div class="summary">{{ row.summary }}</div>
          <div class="tags">
            <el-tag v-for="t in row.industryTags.slice(0, 4)" :key="`i-${t}`" size="small" effect="plain">{{ t }}</el-tag>
            <el-tag v-for="t in row.techTags.slice(0, 4)" :key="`t-${t}`" size="small" type="success" effect="plain">{{ t }}</el-tag>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { apiGet } from "../api";

type Item = {
  id: string;
  title: string;
  source: string;
  publishTime: string | null;
  primaryCategory: string;
  heatScore: number;
  noiseScore: number;
  riskLevel: "low" | "medium" | "high";
  summary: string;
  industryTags: string[];
  techTags: string[];
  negativeKeywordsHit: string[];
  contentText: string;
  url?: string;
};

const loading = ref(false);
const items = ref<Item[]>([]);

const q = ref("");
const category = ref<string | null>(null);
const risk = ref<Item["riskLevel"] | null>(null);
const selectedDate = ref<string>(new Date().toISOString().slice(0, 10));

const categoryRows = computed(() => {
  const map = new Map<string, number>();
  for (const item of items.value) {
    map.set(item.primaryCategory, (map.get(item.primaryCategory) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ category: name, count }))
    .sort((a, b) => b.count - a.count);
});

const filtered = computed(() => {
  const needle = q.value.trim().toLowerCase();
  return items.value.filter((i) => {
    if (category.value && i.primaryCategory !== category.value) return false;
    if (risk.value && i.riskLevel !== risk.value) return false;
    if (!needle) return true;
    return `${i.title}\n${i.summary}\n${i.contentText}`.toLowerCase().includes(needle);
  });
});

async function load() {
  loading.value = true;
  try {
    const r = await apiGet<{ ok: boolean; stage: string; items: Item[] }>(
      `/api/news?stage=scored&date=${encodeURIComponent(selectedDate.value)}`
    );
    items.value = r.items ?? [];
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  load().catch(() => {
    items.value = [];
  });
});

watch(selectedDate, () => {
  category.value = null;
  risk.value = null;
  load().catch(() => (items.value = []));
});
</script>

<style scoped>
.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.title {
  font-weight: 700;
  color: #111827;
}
.sub {
  margin-top: 4px;
  font-size: 12px;
  color: #6b7280;
}
.actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.category-bar {
  margin-bottom: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.meta {
  margin-top: 4px;
  font-size: 12px;
  color: #6b7280;
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.summary {
  margin-top: 6px;
  font-size: 13px;
  color: #374151;
}
.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.open-link {
  font-size: 12px;
  opacity: 0.9;
}
.tags {
  margin-top: 8px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
</style>
