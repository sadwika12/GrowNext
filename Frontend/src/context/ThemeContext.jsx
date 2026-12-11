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

const SIZE_KEY = "oh_text_size";
const MOTION_KEY = "oh_reduce_motion";
export const TEXT_SIZES = { small: "15px", default: "16px", large: "18px" };

function read(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage can be blocked */ }
}

export function ThemeProvider({ children }) {
  const [textSize, setTextSizeState] = useState(() => (read(SIZE_KEY, "default") in TEXT_SIZES ? read(SIZE_KEY, "default") : "default"));
  const [reduceMotion, setReduceMotionState] = useState(() => read(MOTION_KEY, "false") === "true");
  const setTextSize = useCallback((next) => { setTextSizeState(next); write(SIZE_KEY, next); }, []);
  const setReduceMotion = useCallback((next) => { setReduceMotionState(next); write(MOTION_KEY, String(next)); }, []);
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
  const value = useMemo(
    () => ({ mode, setMode, resolved, textSize, setTextSize, reduceMotion, setReduceMotion }),
    [mode, setMode, resolved, textSize, setTextSize, reduceMotion, setReduceMotion],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside <ThemeProvider>");
  return context;
}

// Called by the signed-in layout only, so the landing and login pages always stay light.
export function useApplyTheme() {
  const { resolved, textSize, reduceMotion } = useTheme();
  useLayoutEffect(() => {
    document.documentElement.style.fontSize = TEXT_SIZES[textSize];
    return () => { document.documentElement.style.fontSize = ""; };
  }, [textSize]);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduceMotion);
    return () => document.documentElement.classList.remove("reduce-motion");
  }, [reduceMotion]);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    return () => document.documentElement.classList.remove("dark");
  }, [resolved]);
}