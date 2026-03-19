import { createRouter, createWebHistory } from "vue-router";
import DashboardPage from "./views/DashboardPage.vue";
import NewsListPage from "./views/NewsListPage.vue";
import ReportsPage from "./views/ReportsPage.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: DashboardPage },
    { path: "/news", component: NewsListPage },
    { path: "/reports", component: ReportsPage }
  ]
});

