import api, { setAccessToken } from "./api.js";

export async function loginUser(payload) {
  const { data } = await api.post("/auth/login", payload);
  if (data.accessToken) setAccessToken(data.accessToken);
  return data;
}

export async function registerUser(payload) {
  const { data } = await api.post("/auth/register", payload);
  if (data.accessToken) setAccessToken(data.accessToken);
  return data;
}

export async function getCurrentUser() {
  try {
    const { data } = await api.get("/auth/me");
    return data;
  } catch (error) {
    if (error.response?.status === 401) return null;
    throw error;
  }
}

export async function logoutUser() {
  try {
    await api.post("/auth/logout");
  } finally {
    setAccessToken("");
  }
}

// Controller expects { credential } — fixed from { token }
export async function googleLogin(credential) {
  const { data } = await api.post("/auth/google", { credential });
  if (data.accessToken) setAccessToken(data.accessToken);
  return data;
}

export async function githubLogin(code) {
  const { data } = await api.post("/auth/github", { code });
  if (data.accessToken) setAccessToken(data.accessToken);
  return data;
}

export async function updateUserProfile(payload) {
  const { data } = await api.patch("/auth/profile", payload);
  return data;
}

export async function forgotPassword(email) {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data;
}

export async function resetPassword(token, password) {
  const { data } = await api.post("/auth/reset-password", { token, password });
  return data;
}

export async function promoteUserRole(userId, role) {
  const { data } = await api.patch(`/auth/users/${userId}/role`, { role });
  return data;
}
