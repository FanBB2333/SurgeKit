import { useEffect, useState } from "react";

export type ThemeMode = "light" | "dark" | "system";

const KEY = "surgekit.theme";

function apply(mode: ThemeMode) {
  const effective =
    mode === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : mode;
  document.documentElement.classList.toggle("dark", effective === "dark");
}

export function loadTheme(): ThemeMode {
  const v = localStorage.getItem(KEY);
  if (v === "light" || v === "dark" || v === "system") return v;
  return "system";
}

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const m = loadTheme();
    apply(m);
    return m;
  });

  const setMode = (m: ThemeMode) => {
    localStorage.setItem(KEY, m);
    apply(m);
    setModeState(m);
  };

  useEffect(() => {
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode]);

  return { mode, setMode };
}
