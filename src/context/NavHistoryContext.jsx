import { createContext, useContext, useEffect, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORAGE_KEY = "fundora_nav_history_v1";
const MAX_ENTRIES = 60;

const NavHistoryContext = createContext({ prevEntry: null });

function getRouteLabel(pathname) {
  if (!pathname || pathname === "/") return "Home";
  if (pathname === "/explore") return "Explore";
  if (pathname === "/creators") return "Creators";
  if (pathname.startsWith("/creator/")) return "Creator";
  if (/^\/campaign\/[^/]+\/edit\/?$/.test(pathname)) return "Edit Campaign";
  if (pathname.startsWith("/campaign/") || pathname.startsWith("/campaigns/")) {
    return "Campaign";
  }
  if (pathname.startsWith("/support/")) return "Support";
  if (pathname === "/create") return "Create Campaign";
  if (pathname === "/dashboard") return "Dashboard";
  if (pathname === "/admin") return "Admin";
  if (pathname === "/analytics") return "Analytics";
  if (pathname === "/profile") return "Profile Settings";
  if (pathname === "/saved") return "Saved Campaigns";
  if (pathname === "/notifications") return "Notifications";
  if (pathname === "/about") return "About";
  if (pathname === "/how-it-works") return "How It Works";
  if (pathname === "/faq") return "FAQ";
  if (pathname === "/trust-safety") return "Trust & Safety";
  if (pathname === "/privacy") return "Privacy Policy";
  if (pathname === "/terms") return "Terms";
  if (pathname === "/login") return "Login";
  if (pathname === "/register") return "Register";
  return "Previous Page";
}

function readStoredStack() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredStack(stack) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stack));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function NavHistoryProvider({ children }) {
  const location = useLocation();
  const navType = useNavigationType();
  const [navStack, setNavStack] = useState(() => readStoredStack());

  const currentIdx = Number.isInteger(window.history.state?.idx)
    ? window.history.state.idx
    : 0;

  useEffect(() => {
    const entry = {
      pathname: location.pathname,
      search: location.search || "",
      label: getRouteLabel(location.pathname),
    };

    setNavStack((prev) => {
      const next = {};
      const keys = Object.keys(prev)
        .map(Number)
        .filter((k) => Number.isInteger(k) && k >= 0)
        .sort((a, b) => a - b);

      for (const k of keys) {
        if (navType === "PUSH" && k > currentIdx) continue;
        next[k] = prev[k];
      }

      const existing = next[currentIdx];
      if (
        navType === "POP" &&
        existing &&
        existing.pathname === entry.pathname &&
        existing.search === entry.search
      ) {
        return prev;
      }

      next[currentIdx] = entry;

      const prunedKeys = Object.keys(next)
        .map(Number)
        .sort((a, b) => a - b);
      if (prunedKeys.length > MAX_ENTRIES) {
        for (const oldKey of prunedKeys.slice(0, prunedKeys.length - MAX_ENTRIES)) {
          delete next[oldKey];
        }
      }

      writeStoredStack(next);
      return next;
    });
  }, [location.pathname, location.search, navType, currentIdx]);

  const prevEntry = currentIdx > 0 ? navStack[currentIdx - 1] || null : null;

  return (
    <NavHistoryContext.Provider value={{ prevEntry }}>
      {children}
    </NavHistoryContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNavHistory() {
  return useContext(NavHistoryContext);
}
