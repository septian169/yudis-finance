import { apiRequest } from "./api";

// GET ringkasan dashboard
export async function getDashboardSummary() {
  return apiRequest("/dashboard/summary");
}
