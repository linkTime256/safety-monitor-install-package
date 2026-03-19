<template>
  <el-card class="run-page">
    <template #header>
      <div class="page-header">
        <div>
          <div class="title">运行流水线</div>
          <div class="sub">此页面默认不自动请求，点击“重新运行”才会抓取与分析。</div>
        </div>
        <router-link to="/reports">
          <el-button plain>查看日报中心</el-button>
        </router-link>
      </div>
    </template>

    <el-alert
      :title="status.error ? `执行失败：${status.error}` : status.message"
      :type="status.stage === 'failed' ? 'error' : status.stage === 'completed' ? 'success' : 'info'"
      :closable="false"
      show-icon
    />

    <el-progress :percentage="status.progress" :status="status.stage === 'failed' ? 'exception' : undefined" style="margin-top: 16px" />

    <div class="meta-grid">
      <div class="meta-item">
        <div class="meta-label">当前阶段</div>
        <div class="meta-value">{{ stageLabel }}</div>
      </div>
      <div class="meta-item">
        <div class="meta-label">开始时间</div>
        <div class="meta-value">{{ formatDateTime(status.startedAt) }}</div>
      </div>
      <div class="meta-item">
        <div class="meta-label">完成时间</div>
        <div class="meta-value">{{ formatDateTime(status.finishedAt) }}</div>
      </div>
      <div class="meta-item">
        <div class="meta-label">最近日报</div>
        <div class="meta-value">{{ status.lastReportDate ?? "-" }}</div>
      </div>
    </div>

    <el-steps :active="activeStep" finish-status="success" style="margin-top: 24px">
      <el-step title="抓取" />
      <el-step title="清洗" />
      <el-step title="分类" />
      <el-step title="评分" />
      <el-step title="整合" />
      <el-step title="日报" />
    </el-steps>

    <div class="actions">
      <el-date-picker
        v-model="runDate"
        type="date"
        value-format="YYYY-MM-DD"
        placeholder="选择运行日期"
        style="width: 150px"
        :disabled="status.running"
      />
      <el-button :disabled="status.running" type="primary" @click="startPipeline">重新运行</el-button>
      <router-link to="/news">
        <el-button>打开热点列表</el-button>
      </router-link>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { apiGet, apiPost } from "../api";
import { formatDateTime } from "../lib/datetime";

type Status = {
  ok?: boolean;
  running: boolean;
  stage: "idle" | "crawling" | "cleaning" | "classifying" | "scoring" | "bundling" | "reporting" | "completed" | "failed";
  progress: number;
  message: string;
  startedAt: string | null;
  finishedAt: string | null;
  lastReportDate: string | null;
  error: string | null;
};

const status = ref<Status>({
  running: false,
  stage: "idle",
  progress: 0,
  message: "等待执行",
  startedAt: null,
  finishedAt: null,
  lastReportDate: null,
  error: null
});
const runDate = ref<string>(new Date().toISOString().slice(0, 10));

let timer: number | null = null;

const activeStep = computed(() => {
  const map: Record<Status["stage"], number> = {
    idle: 0,
    crawling: 0,
    cleaning: 1,
    classifying: 2,
    scoring: 3,
    bundling: 4,
    reporting: 5,
    completed: 6,
    failed: 0
  };
  return map[status.value.stage];
});

const stageLabel = computed(() => {
  const map: Record<Status["stage"], string> = {
    idle: "等待执行",
    crawling: "抓取订阅源",
    cleaning: "清洗数据",
    classifying: "分类打标",
    scoring: "评分降噪",
    bundling: "整合当天文件",
    reporting: "生成日报",
    completed: "已完成",
    failed: "执行失败"
  };
  return map[status.value.stage];
});

async function fetchStatus() {
  status.value = await apiGet<Status>("/api/pipeline/status");
  if (!status.value.running && timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
}

async function startPipeline() {
  await apiPost("/api/pipeline/start", { date: runDate.value });
  await fetchStatus();
  if (timer === null) {
    timer = window.setInterval(() => {
      fetchStatus().catch(() => undefined);
    }, 1000);
  }
}

onBeforeUnmount(() => {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
});
</script>

<style scoped>
.run-page {
  max-width: 980px;
  margin: 0 auto;
}
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.title {
  font-size: 20px;
  font-weight: 800;
  color: #111827;
}
.sub {
  margin-top: 6px;
  font-size: 13px;
  color: #6b7280;
}
.meta-grid {
  margin-top: 20px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.meta-item {
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px;
}
.meta-label {
  font-size: 12px;
  color: #6b7280;
}
.meta-value {
  margin-top: 6px;
  font-size: 14px;
  color: #111827;
  word-break: break-word;
}
.actions {
  margin-top: 24px;
  display: flex;
  gap: 10px;
}
</style>
