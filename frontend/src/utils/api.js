import axios from "axios";
import { getSessionToken, logoutUser } from "./localStorageHelper";

const API_URL = import.meta.env.VITE_API_URL;

export const api = axios.create({ baseURL: API_URL, timeout: 15000 });
api.interceptors.request.use((config) => {
  const token = getSessionToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const adminApi = axios.create({ baseURL: API_URL, timeout: 15000 });
adminApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("adminToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = getSessionToken();
    const authorization = token ? `Bearer ${token}` : undefined;
    if (error.response?.status === 401 && error.config?.headers?.Authorization === authorization) {
      logoutUser();

      const isAdminPage = window.location.pathname.startsWith("/admin");
      const isAuthRequest = error.config?.url?.includes("/auth/");
      if (!isAdminPage && !isAuthRequest && window.location.pathname !== "/register") {
        window.location.href = "/register";
      }
    }

    return Promise.reject(error);
  }
);
adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem("adminToken");
      if (window.location.pathname !== "/admin-login") window.location.href = "/admin-login";
    }
    return Promise.reject(error);
  }
);
