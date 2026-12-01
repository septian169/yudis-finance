import { apiRequest } from "./api";

// ===============================
// TRANSACTIONS
// ===============================

// GET semua transaksi dengan filter
export async function getTransactions(params = {}) {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();

  return apiRequest(`/transactions${query ? `?${query}` : ""}`);
}

// GET transaksi berdasarkan ID
export async function getTransactionById(id) {
  return apiRequest(`/transactions/${id}`);
}

// POST transaksi baru
export async function createTransaction(data) {
  return apiRequest("/transactions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// PUT update transaksi
export async function updateTransaction(id, data) {
  return apiRequest(`/transactions/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// DELETE transaksi
export async function deleteTransaction(id) {
  return apiRequest(`/transactions/${id}`, {
    method: "DELETE",
  });
}

// ===============================
// CATEGORIES
// (Dipertahankan agar import lama tetap bekerja)
// ===============================

export async function getCategories(type) {
  const queryParams = new URLSearchParams();

  if (type) {
    queryParams.append("type", type);
  }

  const query = queryParams.toString();

  return apiRequest(`/categories${query ? `?${query}` : ""}`);
}
