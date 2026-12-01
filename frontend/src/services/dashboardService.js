const API_BASE_URL = "http://127.0.0.1:8000";

async function apiRequest(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    let message = `Request gagal (${response.status})`;

    if (typeof errorData?.detail === "string") {
      message = errorData.detail;
    }

    throw new Error(message);
  }

  return response.json();
}

export async function getDashboardSummary() {
  return apiRequest("/dashboard/summary");
}
