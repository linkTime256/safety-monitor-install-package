<template>
  <el-row :gutter="12">
    <el-col :span="6">
      <el-card>
        <div class="kpi-title">今日抓取数量</div>
        <div class="kpi-value">{{ totals.raw }}</div>
      </el-card>
    </el-col>
    <el-col :span="6">
      <el-card>
        <div class="kpi-title">清洗后数量</div>
        <div class="kpi-value">{{ totals.clean }}</div>
      </el-card>
    </el-col>
    <el-col :span="6">
      <el-card>
        <div class="kpi-title">评分后数量</div>
        <div class="kpi-value">{{ totals.scored }}</div>
      </el-card>
    </el-col>
    <el-col :span="6">
      <el-card>
        <div class="kpi-title">高热度（>=70）</div>
        <div class="kpi-value">{{ hotCount }}</div>
      </el-card>
    </el-col>
  </el-row>

  <el-row :gutter="12" style="margin-top: 12px">
    <el-col :span="14">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>今日热点 Top 10</span>
            <div class="header-actions">
              <router-link to="/reports">
                <el-button size="small" type="primary" plain>打开日报中心</el-button>
              </router-link>
              <router-link to="/run">
                <el-button size="small" plain>运行流水线</el-button>
              </router-link>
              <el-tag effect="plain">按 heatScore 排序</el-tag>
            </div>
          </div>
        </template>
        <el-table :data="top10" size="small" style="width: 100%">
          <el-table-column label="热度" width="70">
            <template #default="{ row }">
              <el-tag :type="row.heatScore >= 80 ? 'danger' : row.heatScore >= 70 ? 'warning' : 'info'">
                {{ row.heatScore }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="primaryCategory" label="分类" width="70" />
          <el-table-column label="标题">
            <template #default="{ row }">
              <el-link v-if="row.url" :href="row.url" target="_blank" type="primary" :underline="false">{{ row.title }}</el-link>
              <span v-else>{{ row.title }}</span>
              <div class="muted">{{ row.source }} · {{ formatDateTime(row.publishTime) }}</div>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-col>

    <el-col :span="10">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>分类占比</span>
          </div>
        </template>
        <el-table :data="categoryRows" size="small" style="width: 100%">
          <el-table-column prop="category" label="分类" width="80" />
          <el-table-column prop="count" label="数量" width="80" />
          <el-table-column label="占比">
            <template #default="{ row }">
              <el-progress :percentage="row.percent" :stroke-width="10" />
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { apiGet } from "../api";
import { formatDateTime } from "../lib/datetime";

type Scored = {
  id: string;
  title: string;
  source: string;
  publishTime: string | null;
  primaryCategory: string;
  heatScore: number;
  url?: string;
};

const scored = ref<Scored[]>([]);
const totals = ref({ raw: 0, clean: 0, scored: 0 });

const top10 = computed(() => scored.value.slice(0, 10));
const hotCount = computed(() => scored.value.filter((n) => n.heatScore >= 70).length);

const categoryRows = computed(() => {
  const m = new Map<string, number>();
  for (const n of scored.value) m.set(n.primaryCategory, (m.get(n.primaryCategory) ?? 0) + 1);
  const total = scored.value.length || 1;
  return Array.from(m.entries())
    .map(([category, count]) => ({ category, count, percent: Math.round((count / total) * 100) }))
    .sort((a, b) => b.count - a.count);
});

async function load() {
  const today = new Date().toISOString().slice(0, 10);
  type ListItem = { id: string };
  const [scoredRes, rawRes, cleanRes] = await Promise.all([
    apiGet<{ ok: boolean; stage: string; items: Scored[] }>(`/api/news?stage=scored&date=${today}`),
    apiGet<{ ok: boolean; stage: string; items: ListItem[] }>(`/api/news?stage=raw&date=${today}`),
    apiGet<{ ok: boolean; stage: string; items: ListItem[] }>(`/api/news?stage=clean&date=${today}`)
  ]);
  scored.value = scoredRes.items ?? [];
  totals.value = { raw: rawRes.items.length, clean: cleanRes.items.length, scored: scored.value.length };
}

onMounted(() => {
  load().catch(() => {
    scored.value = [];
  });
});
</script>

<style scoped>
.kpi-title {
  font-size: 12px;
  color: #6b7280;
}
.kpi-value {
  margin-top: 8px;
  font-size: 28px;
  font-weight: 700;
  color: #111827;
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.muted {
  font-size: 12px;
  color: #6b7280;
  margin-top: 4px;
}
</style>
