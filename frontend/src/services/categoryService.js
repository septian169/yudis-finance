import { apiRequest } from "./api";

// GET kategori
export async function getCategories(type) {
  const queryParams = new URLSearchParams();

  if (type) {
    queryParams.append("type", type);
  }

  const query = queryParams.toString();

  return apiRequest(`/categories${query ? `?${query}` : ""}`);
}

// POST kategori baru
export async function createCategory(categoryData) {
  return apiRequest("/categories", {
    method: "POST",
    body: JSON.stringify(categoryData),
  });
}

// PUT update kategori
export async function updateCategory(id, categoryData) {
  return apiRequest(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(categoryData),
  });
}

// DELETE kategori
export async function deleteCategory(id) {
  return apiRequest(`/categories/${id}`, {
    method: "DELETE",
  });
}
