import { apiRequest, setToken, clearToken } from "./api";

// ==============================
// LOGIN
// ==============================

export async function login(username, password) {
  const response = await apiRequest("/auth/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify({
      username,
      password,
    }),
  });

  setToken(response.access_token);

  return response;
}

// ==============================
// CEK USER AKTIF
// ==============================

export async function getCurrentUser() {
  return apiRequest("/auth/me");
}

// ==============================
// LOGOUT
// ==============================

export function logout() {
  clearToken();
}
