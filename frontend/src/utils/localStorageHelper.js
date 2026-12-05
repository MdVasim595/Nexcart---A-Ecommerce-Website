import { useSyncExternalStore } from "react";

const sessionChangeEvent = "nexcart:session-change";

export const getData = (key) => {
  return JSON.parse(localStorage.getItem(key)) || [];
};

export const setData = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const getSessionToken = () => localStorage.getItem("token");

const getSessionSnapshot = () => getSessionToken() ? localStorage.getItem("user") : null;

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
  try {
    const user = JSON.parse(storedUser);
    return typeof user?.email === "string" ? user : null;
  } catch {
    return null;
  }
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
