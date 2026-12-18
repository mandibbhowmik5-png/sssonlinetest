import axios from "axios";

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "http://localhost:5000/api";
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ctet_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const isTransientWakeup =
      !error.response ||
      error.response.status === 502 ||
      error.response.status === 503;

    if (config && isTransientWakeup && !config._retried) {
      config._retried = true;
      await new Promise((resolve) => setTimeout(resolve, 3500));
      return api(config);
    }

    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== "/login" && currentPath !== "/register") {
        localStorage.removeItem("ctet_token");
        localStorage.removeItem("ctet_user");
      }
    }
    return Promise.reject(error);
  }
);

export default api;
