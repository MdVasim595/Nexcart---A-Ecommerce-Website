import { useSyncExternalStore } from "react";

const sessionChangeEvent = "nexcart:session-change";
const rememberedDeviceKey = "nexcart:remembered-device";

export const getData = (key) => {
  return JSON.parse(localStorage.getItem(key)) || [];
};

export const setData = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const getSessionToken = () => localStorage.getItem("token");

export const getRememberedDevice = () => {
  try {
    const device = JSON.parse(localStorage.getItem(rememberedDeviceKey));
    return typeof device?.email === "string" && typeof device?.token === "string" ? device : null;
  } catch {
    return null;
  }
};

export const saveRememberedDevice = (email, token) => {
  localStorage.setItem(rememberedDeviceKey, JSON.stringify({ email, token }));
};

export const clearRememberedDevice = (token) => {
  if (getRememberedDevice()?.token === token) localStorage.removeItem(rememberedDeviceKey);
};

const getSessionSnapshot = () => getSessionToken() ? localStorage.getItem("user") : null;
const parseSessionUser = (value) => {
  try {
    const user = JSON.parse(value);
    return typeof user?.email === "string" ? user : null;
  } catch {
    return null;
  }
};

export const getStoredSessionUser = () => parseSessionUser(getSessionSnapshot());

const subscribeToSession = (onChange) => {
  window.addEventListener(sessionChangeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(sessionChangeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
};

export const useSessionUser = () => {
  const storedUser = useSyncExternalStore(subscribeToSession, getSessionSnapshot, () => null);
  return parseSessionUser(storedUser);
};

export const saveUserSession = (user, token) => {
  if (typeof user?.email !== "string" || typeof token !== "string" || !token.trim()) {
    throw new Error("The server did not return a valid login session. Please try again.");
  }
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem("token", token);
  window.dispatchEvent(new Event(sessionChangeEvent));
};

export const logoutUser = () => {
  localStorage.removeItem("user");
  localStorage.removeItem("token");
  window.dispatchEvent(new Event(sessionChangeEvent));
};
