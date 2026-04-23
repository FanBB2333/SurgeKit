import { useEffect, useRef, useState } from "react";
import { basename } from "../recent";

interface Props {
  recent: string[];
  onPick: (path: string) => void;
  onRemove: (path: string) => void;
}

export function RecentMenu({ recent, onPick, onRemove }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        className="btn-ghost h-8 w-6 rounded-md text-ink-400 hover:text-ink-700 dark:hover:text-ink-100 text-xs"
        onClick={() => setOpen((v) => !v)}
        disabled={recent.length === 0}
        title="最近打开"
      >
        ▾
      </button>
      {open && recent.length > 0 && (
        <div className="absolute right-0 mt-1 w-[340px] card shadow-pop py-1 z-40">
          <div className="section-title px-3 py-1.5">最近打开</div>
          <ul className="max-h-[320px] overflow-auto">
            {recent.map((p) => (
              <li key={p} className="group flex items-center gap-1 px-1">
                <button
                  className="flex-1 text-left px-2 py-1.5 rounded hover:bg-ink-100 dark:hover:bg-ink-800/60 text-sm"
                  onClick={() => {
                    setOpen(false);
                    onPick(p);
                  }}
                >
                  <div className="truncate">{basename(p)}</div>
                  <div className="text-[11px] text-ink-400 truncate font-mono">{p}</div>
                </button>
                <button
                  className="opacity-0 group-hover:opacity-100 w-6 h-6 text-ink-400 hover:text-red-500 rounded"
                  onClick={() => onRemove(p)}
                  title="移除"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
