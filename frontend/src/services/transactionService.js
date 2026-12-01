const API_BASE_URL = "http://127.0.0.1:8000";

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    let message = `Request gagal (${response.status})`;

    if (typeof errorData?.detail === "string") {
      message = errorData.detail;
    } else if (Array.isArray(errorData?.detail)) {
      message = errorData.detail.map((item) => item.msg).join(", ");
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// ================================
// TRANSACTIONS
// ================================

export async function getTransactions(params = {}) {
  const queryParams = new URLSearchParams({
    limit: params.limit ?? 100,
    offset: params.offset ?? 0,
  });

  if (params.type) {
    queryParams.append("type", params.type);
  }

  if (params.category_id) {
    queryParams.append("category_id", params.category_id);
  }

  if (params.start_date) {
    queryParams.append("start_date", params.start_date);
  }

  if (params.end_date) {
    queryParams.append("end_date", params.end_date);
  }

  return apiRequest(`/transactions?${queryParams.toString()}`);
}

export async function getTransactionById(id) {
  return apiRequest(`/transactions/${id}`);
}

export async function createTransaction(data) {
  return apiRequest("/transactions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTransaction(id, data) {
  return apiRequest(`/transactions/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTransaction(id) {
  return apiRequest(`/transactions/${id}`, {
    method: "DELETE",
  });
}

// ================================
// CATEGORIES
// ================================

export async function getCategories(type = null) {
  const endpoint = type
    ? `/categories?type=${encodeURIComponent(type)}`
    : "/categories";

  return apiRequest(endpoint);
}
