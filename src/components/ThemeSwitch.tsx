import { useEffect, useRef, useState } from "react";
import type { ThemeMode } from "../theme";

interface Props {
  mode: ThemeMode;
  onChange: (m: ThemeMode) => void;
}

const ICONS: Record<ThemeMode, string> = {
  light: "☀",
  dark: "☾",
  system: "◐",
};

const LABELS: Record<ThemeMode, string> = {
  light: "浅色",
  dark: "深色",
  system: "跟随系统",
};

export function ThemeSwitch({ mode, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        className="btn-ghost h-8 w-8 rounded-md inline-flex items-center justify-center text-ink-500 hover:text-ink-900 dark:hover:text-white"
        onClick={() => setOpen((v) => !v)}
        title={`主题：${LABELS[mode]}`}
      >
        <span className="text-base leading-none">{ICONS[mode]}</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-36 card shadow-pop py-1 z-40">
          {(Object.keys(LABELS) as ThemeMode[]).map((m) => (
            <button
              key={m}
              className={[
                "w-full flex items-center gap-2 px-2.5 py-1.5 text-sm text-left rounded",
                m === mode
                  ? "text-accent"
                  : "text-ink-700 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-800/60",
              ].join(" ")}
              onClick={() => {
                onChange(m);
                setOpen(false);
              }}
            >
              <span className="w-4 text-center">{ICONS[m]}</span>
              <span className="flex-1">{LABELS[m]}</span>
              {m === mode && <span className="text-xs">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
