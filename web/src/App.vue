<template>
  <el-container class="app">
    <el-header class="topbar">
    
        <div class="brand">
          <div class="brand-title">安全行业热点监测</div>
          <div class="brand-sub">本地运行 · JSON 存储</div>
        </div>
        <el-menu mode="horizontal" :default-active="$route.path" router class="menu">
          <el-menu-item index="/">仪表盘</el-menu-item>
          <el-menu-item index="/news">热点列表</el-menu-item>
          <el-menu-item index="/reports">日报中心</el-menu-item>
          <el-menu-item index="/run">运行流水线</el-menu-item>
        </el-menu>
  
    </el-header>

    <el-main class="main">
      <router-view :key="$route.fullPath" />
    </el-main>
  </el-container>
</template>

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
