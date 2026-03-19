<template>
  <el-container class="app">
    <el-header class="topbar">
      <div class="brand">
        <div class="brand-title">安全行业热点监测</div>
        <div class="brand-sub">本地运行 / JSON 存储</div>
      </div>
      <el-menu mode="horizontal" :default-active="$route.path" router class="menu">
        <el-menu-item index="/">仪表盘</el-menu-item>
        <el-menu-item index="/news">热点列表</el-menu-item>
        <el-menu-item index="/peers">同行动态</el-menu-item>
        <el-menu-item index="/reports">日报中心</el-menu-item>
        <el-menu-item index="/run">运行流水线</el-menu-item>
      </el-menu>
    </el-header>

    <el-main class="main">
      <section class="stats-strip">
        <el-card shadow="never" class="stats-card" :body-style="{ padding: '10px 14px' }">
          <div class="stats-head">
            <div class="stats-title">多维统计</div>
            <el-button link size="small" @click="refreshSummary">刷新</el-button>
          </div>
          <div v-if="summary" class="stats-tabs">
            <button class="stats-tab" :class="{ active: selectedDimension === 'month' }" @click="selectedDimension = 'month'">
              本月
            </button>
            <button class="stats-tab" :class="{ active: selectedDimension === 'week' }" @click="selectedDimension = 'week'">
              本周
            </button>
            <button class="stats-tab" :class="{ active: selectedDimension === 'today' }" @click="selectedDimension = 'today'">
              今日
            </button>
          </div>
          <div v-if="summary" class="stats-grid">
            <div class="stats-item active-panel">
              <div class="label">{{ activeStats.label }}</div>
              <div class="value">{{ activeStats.value }}</div>
              <div class="sub">{{ activeStats.sub }}</div>
            </div>
            <div class="stats-item">
              <div class="label">本月峰值</div>
              <div class="value">{{ summary.month.maxDay?.count ?? 0 }}</div>
              <div class="sub">{{ summary.month.maxDay?.date ?? "-" }}</div>
            </div>
            <div class="stats-item">
              <div class="label">周次</div>
              <div class="value">{{ summary.week.isoWeek }}</div>
              <div class="sub">{{ summary.week.label }}</div>
            </div>
          </div>
          <div v-if="summary" class="month-days">
            <div class="month-days-title">本月每日数据</div>
            <div class="month-days-grid">
              <div v-for="d in summary.month.byDate" :key="d.date" class="day-item">
                <span class="day-date">{{ d.date.slice(8) }}日</span>
                <span class="day-count">{{ d.count }}</span>
              </div>
            </div>
          </div>
          <div v-else class="stats-empty">统计数据加载中...</div>
        </el-card>
      </section>

      <router-view :key="$route.fullPath" />
    </el-main>
  </el-container>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { apiGet } from "./api";

type SummaryResponse = {
  ok: true;
  generatedAt: string;
  month: {
    year: number;
    month: number;
    label: string;
    totalScored: number;
    daysWithData: number;
    averagePerDay: number;
    maxDay: { date: string; count: number } | null;
    byDate: Array<{ date: string; count: number }>;
  };
  week: {
    isoYear: number;
    isoWeek: number;
    label: string;
    dateFrom: string;
    dateTo: string;
    totalScored: number;
    daysWithData: number;
    byDate: Array<{ date: string; count: number }>;
  };
  today: {
    date: string;
    totalScored: number;
  };
};

const summary = ref<SummaryResponse | null>(null);
const selectedDimension = ref<"month" | "week" | "today">("month");

const activeStats = computed(() => {
  if (!summary.value) return { label: "-", value: 0, sub: "-" };
  if (selectedDimension.value === "month") {
    return {
      label: `${summary.value.month.label} 汇总`,
      value: summary.value.month.totalScored,
      sub: `有数据 ${summary.value.month.daysWithData} 天，日均 ${summary.value.month.averagePerDay}`
    };
  }
  if (selectedDimension.value === "week") {
    return {
      label: "本周汇总",
      value: summary.value.week.totalScored,
      sub: `${summary.value.week.dateFrom} ~ ${summary.value.week.dateTo}`
    };
  }
  return {
    label: "今日汇总",
    value: summary.value.today.totalScored,
    sub: summary.value.today.date
  };
});

async function refreshSummary() {
  summary.value = await apiGet<SummaryResponse>("/api/stats/summary");
}

onMounted(() => {
  refreshSummary().catch(() => {
    summary.value = null;
  });
});
</script>

<style scoped>
.app {
  min-height: 100vh;
}
.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid var(--el-border-color);
  background: linear-gradient(180deg, #0b1220 0%, #0f172a 100%);
  color: #e5e7eb;
}
.brand {
  flex: 0 0 160px;
  max-width: 160px;
  padding: 8px;
  display: flex;
  flex-direction: column;
}
.brand-title {
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.3px;
  line-height: 1.1;
}
.brand-sub {
  margin-top: 4px;
  font-size: 12px;
  opacity: 0.75;
}
.menu {
  flex: 1;
  min-width: 0;
  background: transparent;
  border-bottom: none;
}
.menu :deep(.el-menu-item) {
  color: #e5e7eb;
}
.menu :deep(.el-menu-item.is-active) {
  color: #ffffff;
  border-bottom-color: #60a5fa;
}
.main {
  background: #f6f7fb;
}
.stats-strip {
  margin-bottom: 12px;
}
.stats-card {
  border-radius: 12px;
}
.stats-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.stats-title {
  font-size: 13px;
  font-weight: 700;
  color: #111827;
}
.stats-grid {
  margin-top: 8px;
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.stats-tabs {
  margin-top: 8px;
  display: flex;
  gap: 8px;
}
.stats-tab {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 4px 12px;
  font-size: 12px;
  background: #fff;
  color: #374151;
  cursor: pointer;
}
.stats-tab.active {
  color: #fff;
  background: #2563eb;
  border-color: #2563eb;
}
.stats-item {
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 10px;
}
.active-panel {
  background: #eff6ff;
  border-color: #93c5fd;
}
.label {
  font-size: 12px;
  color: #6b7280;
}
.value {
  margin-top: 6px;
  font-size: 24px;
  line-height: 1;
  font-weight: 800;
  color: #111827;
}
.sub {
  margin-top: 6px;
  font-size: 12px;
  color: #6b7280;
}
.stats-empty {
  margin-top: 8px;
  font-size: 12px;
  color: #6b7280;
}
.month-days {
  margin-top: 10px;
}
.month-days-title {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 6px;
}
.month-days-grid {
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  gap: 6px;
}
.day-item {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 4px 6px;
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  background: #fff;
}
.day-date {
  color: #6b7280;
}
.day-count {
  color: #111827;
  font-weight: 600;
}
@media (max-width: 960px) {
  .brand {
    flex-basis: 220px;
    max-width: 220px;
  }
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .month-days-grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .topbar {
    height: auto;
    min-height: 60px;
    align-items: flex-start;
    flex-direction: column;
    padding-top: 6px;
  }
  .brand {
    flex: 0 0 auto;
    max-width: none;
    width: 100%;
  }
  .menu {
    width: 100%;
  }
  .stats-grid {
    grid-template-columns: 1fr;
  }
  .month-days-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
