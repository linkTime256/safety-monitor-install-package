<template>
  <el-row :gutter="12">
    <el-col :span="7">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>历史日报</span>
            <el-button size="small" @click="load">刷新</el-button>
          </div>
        </template>
        <el-empty v-if="dates.length === 0" description="暂无日报，请先运行流水线生成。" />
        <el-menu v-else :default-active="selected ?? ''" @select="onSelect">
          <el-menu-item v-for="d in dates" :key="d" :index="d">{{ d }}</el-menu-item>
        </el-menu>
      </el-card>
    </el-col>

    <el-col :span="17">
      <el-card v-loading="loading">
        <template #header>
          <div class="card-header">
            <div class="title">
              日报预览
              <el-tag v-if="selected" effect="plain" style="margin-left: 8px">{{ selected }}</el-tag>
            </div>
            <div class="actions">
              <el-radio-group v-model="region" size="small">
                <el-radio-button label="all">全部 {{ stats.total }}</el-radio-button>
                <el-radio-button label="cn">国内 {{ stats.cn }}</el-radio-button>
                <el-radio-button label="intl">国外 {{ stats.intl }}</el-radio-button>
              </el-radio-group>
              <el-radio-group v-model="format" size="small">
                <el-radio-button label="md">Markdown</el-radio-button>
                <el-radio-button label="html">HTML</el-radio-button>
              </el-radio-group>
              <el-button size="small" :disabled="!selected" @click="openFile">打开</el-button>
            </div>
          </div>
        </template>

        <div class="region-tip" v-if="selected">
          当前统计维度：{{ region === 'all' ? '全部' : region === 'cn' ? '国内' : '国外' }}
        </div>

        <el-empty v-if="!selected" description="请选择左侧日期" />
        <template v-else>
          <div v-if="format === 'md'" class="md" v-html="contentHtml"></div>
          <iframe v-else class="frame" :src="`/api/reports/${selected}?format=html`" />
        </template>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { apiGet } from "../api";

type ScoredItem = {
  country?: string;
};

const dates = ref<string[]>([]);
const selected = ref<string | null>(null);
const loading = ref(false);
const content = ref("");
const format = ref<"md" | "html">("md");
const region = ref<"all" | "cn" | "intl">("all");
const stats = ref({ total: 0, cn: 0, intl: 0 });

const contentHtml = computed(() => linkifyPreserveText(content.value));

async function load() {
  const r = await apiGet<{ ok: boolean; dates: string[] }>("/api/reports");
  dates.value = r.dates ?? [];
  if (!selected.value && dates.value.length) selected.value = dates.value[0]!;
}

function onSelect(d: string) {
  selected.value = d;
}

async function loadMd() {
  if (!selected.value) return;
  loading.value = true;
  try {
    const res = await fetch(`/api/reports/${selected.value}?format=md`);
    content.value = res.ok ? await res.text() : "未找到日报文件";
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  if (!selected.value) {
    stats.value = { total: 0, cn: 0, intl: 0 };
    return;
  }
  const r = await apiGet<{ ok: boolean; stage: string; items: ScoredItem[] }>(
    `/api/news?stage=scored&date=${encodeURIComponent(selected.value)}`
  );
  const all = r.items ?? [];
  const cn = all.filter((item) => (item.country ?? "").toUpperCase() === "CN").length;
  stats.value = { total: all.length, cn, intl: all.length - cn };
}

function openFile() {
  if (!selected.value) return;
  window.open(`/api/reports/${selected.value}?format=${format.value}`, "_blank");
}

watch([selected, format], () => {
  if (format.value === "md") loadMd().catch(() => (content.value = ""));
});

watch(selected, () => {
  loadStats().catch(() => {
    stats.value = { total: 0, cn: 0, intl: 0 };
  });
});

onMounted(() => {
  load()
    .then(() => loadStats())
    .catch(() => {
      dates.value = [];
      stats.value = { total: 0, cn: 0, intl: 0 };
    });
});

function linkifyPreserveText(text: string) {
  const escaped = escapeHtml(text);
  const withLinks = escaped.replace(/(https?:\/\/[^\s<>"')\]]+)/g, (m) => `<a href="${m}" target="_blank" rel="noreferrer">${m}</a>`);
  return withLinks.replace(/\n/g, "<br/>");
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.title {
  font-weight: 700;
  color: #111827;
}
.actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.region-tip {
  margin-bottom: 10px;
  font-size: 12px;
  color: #6b7280;
}
.md {
  white-space: pre-wrap;
  word-break: break-word;
  background: #0b1220;
  color: #e5e7eb;
  border-radius: 10px;
  padding: 12px;
  margin: 0;
  min-height: 60vh;
  font-size: 12px;
  line-height: 1.7;
}
.md :deep(a) {
  color: #93c5fd;
  text-decoration: underline;
}
.frame {
  width: 100%;
  height: 70vh;
  border: 1px solid var(--el-border-color);
  border-radius: 10px;
}
</style>
