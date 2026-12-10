import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";

// "light", "dark" or "system" (follow the device). Stored in this browser only.
const KEY = "oh_theme";
const ThemeContext = createContext(null);

function readStored() {
  try {
    const value = localStorage.getItem(KEY);
    return ["light", "dark", "system"].includes(value) ? value : "system";
  } catch {
    return "system";
  }
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(readStored);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!query) return undefined;
    const onChange = (event) => setSystemDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const setMode = useCallback((next) => {
    setModeState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage can be blocked; the choice then lasts until the page is closed */
    }
  }, []);

  const resolved = mode === "system" ? (systemDark ? "dark" : "light") : mode;
  const value = useMemo(() => ({ mode, setMode, resolved }), [mode, setMode, resolved]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside <ThemeProvider>");
  return context;
}

// Called by the signed-in layout only, so the landing and login pages always stay light.
export function useApplyTheme() {
  const { resolved } = useTheme();
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    return () => document.documentElement.classList.remove("dark");
  }, [resolved]);
}