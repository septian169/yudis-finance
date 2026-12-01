import { apiRequest } from "./api";

// GET daftar tabungan
export async function getSavings() {
  return apiRequest("/savings");
}

// GET ringkasan tabungan
export async function getSavingsSummary() {
  return apiRequest("/savings/summary");
}

// POST transaksi tabungan
export async function createSavingsTransaction(data) {
  return apiRequest("/savings", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// DELETE transaksi tabungan
export async function deleteSavingsTransaction(id) {
  return apiRequest(`/savings/${id}`, {
    method: "DELETE",
  });
}
