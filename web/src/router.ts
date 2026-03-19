import { createRouter, createWebHistory } from "vue-router";
import DashboardPage from "./views/DashboardPage.vue";
import NewsListPage from "./views/NewsListPage.vue";
import PeerDynamicsPage from "./views/PeerDynamicsPage.vue";
import ReportsPage from "./views/ReportsPage.vue";
import RunPipelinePage from "./views/RunPipelinePage.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: DashboardPage },
    { path: "/news", component: NewsListPage },
    { path: "/peers", component: PeerDynamicsPage },
    { path: "/reports", component: ReportsPage },
    { path: "/run", component: RunPipelinePage }
  ]
});
