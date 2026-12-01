const API_BASE_URL = "http://127.0.0.1:8000";

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.detail || `Request gagal (${response.status})`);
  }

  return data;
}

export async function getCategories(type = null) {
  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  return apiRequest(`/categories${query}`);
}

export async function createCategory(categoryData) {
  return apiRequest("/categories", {
    method: "POST",
    body: JSON.stringify(categoryData),
  });
}

export async function updateCategory(id, categoryData) {
  return apiRequest(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(categoryData),
  });
}

export async function deleteCategory(id) {
  return apiRequest(`/categories/${id}`, {
    method: "DELETE",
  });
}
