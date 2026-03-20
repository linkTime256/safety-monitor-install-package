<template>
  <el-card v-loading="loading">
    <template #header>
      <div class="header">
        <div class="title">{{ item?.title ?? "热点详情" }}</div>
        <div class="actions">
          <el-button @click="back">返回列表</el-button>
          <el-button v-if="item?.url" type="primary" plain @click="openLink">打开原文</el-button>
        </div>
      </div>
    </template>

    <div v-if="item" class="meta">
      <el-tag :type="item.heatScore >= 80 ? 'danger' : item.heatScore >= 70 ? 'warning' : 'info'">
        热度 {{ item.heatScore }}
      </el-tag>
      <el-tag effect="plain">{{ item.primaryCategory }}</el-tag>
      <el-tag effect="plain">风险 {{ item.riskLevel }}</el-tag>
      <el-tag effect="plain">关联 {{ item.relevanceLevel }}</el-tag>
      <span class="muted">{{ item.source }} · {{ item.publishTime ?? "未知时间" }}</span>
    </div>

    <el-divider />

    <el-row :gutter="12">
      <el-col :span="12">
        <el-card shadow="never">
          <template #header>摘要</template>
          <div class="text">{{ item?.summary || "—" }}</div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never">
          <template #header>关联分析</template>
          <div class="text">{{ item?.relevanceReason || "—" }}</div>
          <div v-if="item?.relatedCapabilities?.length" style="margin-top: 10px" class="chips">
            <el-tag v-for="c in item.relatedCapabilities" :key="c" size="small" type="success" effect="plain">
              {{ c }}
            </el-tag>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" style="margin-top: 12px">
      <el-col :span="24">
        <el-card shadow="never">
          <template #header>标签</template>
          <div class="chips">
            <el-tag v-for="t in item?.industryTags ?? []" :key="`i-${t}`" size="small" effect="plain">{{ t }}</el-tag>
            <el-tag v-for="t in item?.techTags ?? []" :key="`t-${t}`" size="small" type="success" effect="plain">{{ t }}</el-tag>
            <el-tag v-for="t in item?.accidentTypes ?? []" :key="`a-${t}`" size="small" type="danger" effect="plain">{{ t }}</el-tag>
            <el-tag v-for="t in item?.companies ?? []" :key="`c-${t}`" size="small" type="info" effect="plain">{{ t }}</el-tag>
            <el-tag v-for="t in item?.scenarios ?? []" :key="`s-${t}`" size="small" type="warning" effect="plain">{{ t }}</el-tag>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" style="margin-top: 12px">
      <el-col :span="24">
        <el-card shadow="never">
          <template #header>正文（清洗后文本）</template>
          <pre class="pre">{{ item?.contentText ?? "" }}</pre>
        </el-card>
      </el-col>
    </el-row>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { apiGet } from "../api";

const props = defineProps<{ id: string }>();
const router = useRouter();
const loading = ref(false);
type NewsDetailItem = {
  id: string;
  title: string;
  source: string;
  publishTime: string | null;
  primaryCategory: string;
  heatScore: number;
  noiseScore: number;
  riskLevel: "low" | "medium" | "high";
  relevanceLevel: "low" | "medium" | "high";
  relevanceReason: string;
  relatedCapabilities: string[];
  summary: string;
  contentText: string;
  industryTags: string[];
  techTags: string[];
  accidentTypes: string[];
  companies: string[];
  scenarios: string[];
  url?: string;
};

const item = ref<NewsDetailItem | null>(null);

function back() {
  router.push("/news");
}
function openLink() {
  if (!item.value?.url) return;
  window.open(item.value.url, "_blank");
}

async function load() {
  loading.value = true;
  try {
    const r = await apiGet<{ ok: boolean; item: NewsDetailItem }>(`/api/news/${props.id}`);
    item.value = r.item;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  load().catch(() => {
    item.value = null;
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
  font-weight: 800;
  color: #111827;
  line-height: 1.3;
}
.actions {
  display: flex;
  gap: 8px;
}
.meta {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.muted {
  color: #6b7280;
  font-size: 12px;
}
.text {
  color: #111827;
  font-size: 13px;
  line-height: 1.7;
}
.chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.pre {
  white-space: pre-wrap;
  word-break: break-word;
  background: #0b1220;
  color: #e5e7eb;
  border-radius: 10px;
  padding: 12px;
  margin: 0;
  font-size: 12px;
}
</style>

