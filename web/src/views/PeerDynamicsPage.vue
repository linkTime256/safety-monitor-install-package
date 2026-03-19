<template>
  <el-card>
    <template #header>
      <div class="header">
        <div>
          <div class="title">同行动态</div>
          <div class="sub">默认显示前 200 条，按发布时间/抓取时间倒序</div>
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
          <el-input v-model="q" placeholder="搜索标题/内容/来源" clearable style="width: 280px" />
        </div>
      </div>
    </template>

    <el-table :data="filtered" size="small" style="width: 100%" v-loading="loading">
      <el-table-column label="时间" width="180">
        <template #default="{ row }">
          <span>{{ formatDateTime(row.publishTime ?? row.fetchedAt) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="来源" prop="source" width="180" />
      <el-table-column label="标题">
        <template #default="{ row }">
          <div class="title-row">
            <el-link v-if="row.url" :href="row.url" target="_blank" type="primary" :underline="false">{{ row.title }}</el-link>
            <span v-else>{{ row.title }}</span>
          </div>
          <div class="summary">{{ row.content }}</div>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { apiGet } from "../api";
import { formatDateTime } from "../lib/datetime";

type PeerItem = {
  id: string;
  title: string;
  content: string;
  publishTime: string | null;
  source: string;
  sourceType: "policy" | "media" | "news";
  country: string;
  url: string;
  fetchedAt: string;
};

const loading = ref(false);
const q = ref("");
const selectedDate = ref<string>(new Date().toISOString().slice(0, 10));
const items = ref<PeerItem[]>([]);

const filtered = computed(() => {
  const needle = q.value.trim().toLowerCase();
  if (!needle) return items.value;
  return items.value.filter((item) => `${item.title}\n${item.content}\n${item.source}`.toLowerCase().includes(needle));
});

async function load() {
  loading.value = true;
  try {
    const r = await apiGet<{ ok: boolean; total: number; items: PeerItem[] }>(
      `/api/competitors?date=${encodeURIComponent(selectedDate.value)}&limit=200`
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
  load().catch(() => {
    items.value = [];
  });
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
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.summary {
  margin-top: 6px;
  font-size: 13px;
  color: #374151;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
