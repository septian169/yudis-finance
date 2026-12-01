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

  if (response.status === 204) return null;

  return response.json();
}

export async function getSavings() {
  return apiRequest("/savings");
}

export async function getSavingsSummary() {
  return apiRequest("/savings/summary");
}

export async function createSavingsTransaction(data) {
  return apiRequest("/savings", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function deleteSavingsTransaction(id) {
  return apiRequest(`/savings/${id}`, {
    method: "DELETE",
  });
}
