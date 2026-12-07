import axios from "axios";
import { clearRememberedDevice, getRememberedDevice, getSessionToken, getStoredSessionUser, logoutUser, saveUserSession } from "./localStorageHelper";

const API_URL = import.meta.env.VITE_API_URL;

export const authApi = axios.create({ baseURL: API_URL, timeout: 15000 });

export async function signInOnRememberedDevice(device) {
  try {
    const { data } = await authApi.post("/auth/remembered-login", { email: device.email, deviceToken: device.token });
    return data;
  } catch (error) {
    if (error.response?.status !== 401) throw error;
    clearRememberedDevice(device.token);
    return null;
  }
}

export async function forgetRememberedDevice() {
  const device = getRememberedDevice();
  if (!device) return;
  await authApi.post("/auth/forget-device", { deviceToken: device.token });
  clearRememberedDevice(device.token);
}

let refreshInProgress;
let lastRefresh;

async function refreshUserSession(token) {
  const device = getRememberedDevice();
  if (!device || device.email !== getStoredSessionUser()?.email) return;
  if (refreshInProgress?.token === token) return refreshInProgress.promise;
  const promise = signInOnRememberedDevice(device).then((session) => {
    if (session && getSessionToken() === token && getRememberedDevice()?.token === device.token) {
      saveUserSession(session.user, session.token);
      lastRefresh = { before: `Bearer ${token}`, after: session.token };
    }
  }).finally(() => {
    if (refreshInProgress?.promise === promise) refreshInProgress = undefined;
  });
  refreshInProgress = { token, promise };
  return promise;
}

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
  async (error) => {
    const { config } = error;
    const token = getSessionToken();
    if (error.response?.status !== 401 || !token || !config?.headers?.Authorization) throw error;
    if (!config.retriedAfterRefresh && config.headers.Authorization === `Bearer ${token}`) {
      await refreshUserSession(token);
    }
    const currentToken = getSessionToken();
    if (!config.retriedAfterRefresh && lastRefresh &&
      config.headers.Authorization === lastRefresh.before && currentToken === lastRefresh.after) {
      return api({ ...config, retriedAfterRefresh: true });
    }
    if (currentToken && config.headers.Authorization === `Bearer ${currentToken}`) {
      logoutUser();

      const isAdminPage = window.location.pathname.startsWith("/admin");
      const isAuthRequest = config.url?.includes("/auth/");
      if (!isAdminPage && !isAuthRequest && window.location.pathname !== "/register") {
        window.location.href = "/register";
      }
    }

    throw error;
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
