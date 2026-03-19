<template>
  <el-container class="app">
    <el-header class="topbar">
      <div class="topbar-left">
        <div class="brand">
          <div class="brand-title">安全行业热点监测</div>
          <div class="brand-sub">本地运行 · JSON 存储</div>
        </div>
        <el-menu mode="horizontal" :default-active="$route.path" router class="menu">
          <el-menu-item index="/">仪表盘</el-menu-item>
          <el-menu-item index="/news">热点列表</el-menu-item>
          <el-menu-item index="/reports">日报中心</el-menu-item>
        </el-menu>
      </div>
      <div class="topbar-right">
        <el-tag effect="plain">MVP</el-tag>
        <el-button type="primary" :loading="running" @click="runPipeline">
          运行流水线（抓取→日报）
        </el-button>
      </div>
    </el-header>

    <el-main class="main">
      <router-view :key="$route.fullPath" />
    </el-main>
  </el-container>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { apiPost } from "./api";

const route = useRoute();
const router = useRouter();
const running = ref(false);

async function runPipeline() {
  running.value = true;
  try {
    const r = await apiPost<{ ok: boolean; totals: any; report: string }>("/api/pipeline/run", {});
    if (r.ok) {
      ElMessage.success(`已生成日报：${r.report}`);
      await router.push("/news");
    } else {
      ElMessage.error("流水线运行失败");
    }
  } catch (e: any) {
    ElMessage.error(e?.message ?? "流水线运行失败");
  } finally {
    running.value = false;
  }
}
</script>

<style scoped>
.app {
  min-height: 100vh;
}
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--el-border-color);
  background: linear-gradient(180deg, #0b1220 0%, #0f172a 100%);
  color: #e5e7eb;
}
.topbar-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.brand {
  padding: 8px 8px;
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
</style>

