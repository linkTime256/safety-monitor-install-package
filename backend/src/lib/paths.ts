import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// backend/src/lib -> workspace root
export const workspaceRoot = path.resolve(__dirname, "..", "..", "..");

export const dataDir = path.join(workspaceRoot, "data");
export const reportDir = path.join(workspaceRoot, "report");
export const dailyDir = path.join(dataDir, "daily");

export function dataPath(filename: string) {
  return path.join(dataDir, filename);
}

export function reportPath(filename: string) {
  return path.join(reportDir, filename);
}

export function dailyDataPath(date: string, filename: string) {
  return path.join(dailyDir, date, filename);
}

