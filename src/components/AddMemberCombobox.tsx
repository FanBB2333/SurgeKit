import { useEffect, useMemo, useRef, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  options: string[];
  onAdd: (name: string) => void;
  existing?: string[];
  placeholder?: string;
  className?: string;
}

export function AddMemberCombobox({
  options,
  onAdd,
  existing = [],
  placeholder = "Add member…",
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const existingSet = useMemo(() => new Set(existing), [existing]);
  const q = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    const base = options.filter((o) => !existingSet.has(o));
    if (!q) return base;
    return base.filter((o) => o.toLowerCase().includes(q));
  }, [options, existingSet, q]);

  const showCreate =
    query.trim().length > 0 &&
    !options.some((o) => o.toLowerCase() === q) &&
    !existingSet.has(query.trim());

  useEffect(() => {
    setCursor(0);
  }, [query, open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery("");
    }
  }, [open]);

  const pick = (name: string) => {
    const n = name.trim();
    if (!n) return;
    if (existingSet.has(n)) return;
    onAdd(n);
    setQuery("");
    setOpen(false);
  };

  const totalItems = filtered.length + (showCreate ? 1 : 0);

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, Math.max(0, totalItems - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (cursor < filtered.length) {
        pick(filtered[cursor]);
      } else if (showCreate) {
        pick(query);
      } else if (filtered[0]) {
        pick(filtered[0]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1 h-7 px-2 rounded-md text-[13px] font-mono",
            "border border-dashed border-ink-300 dark:border-ink-700",
            "text-ink-500 hover:text-ink-800 dark:hover:text-ink-100",
            "hover:border-accent/60 hover:bg-accent-soft/40 dark:hover:bg-accent/10",
            "transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
            className
          )}
        >
          <Plus className="h-3 w-3" />
          {placeholder}
          <ChevronDown className="h-3 w-3 text-ink-400 ml-0.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[260px] p-0">
        <div className="p-1.5 border-b border-ink-100 dark:border-ink-800/60">
          <Input
            ref={inputRef}
            mono
            className="h-7 text-[13px]"
            placeholder="Search or type new…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKey}
          />
        </div>
        <ScrollArea className="max-h-[240px]">
          <div ref={listRef} className="p-1">
            {filtered.length === 0 && !showCreate && (
              <div className="px-2 py-3 text-center text-xs text-ink-400">
                No matching policies
              </div>
            )}
            {filtered.map((opt, i) => {
              const active = i === cursor;
              return (
                <button
                  key={opt}
                  type="button"
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => pick(opt)}
                  className={cn(
                    "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] font-mono text-left",
                    active
                      ? "bg-ink-100 dark:bg-ink-800"
                      : "hover:bg-ink-100/70 dark:hover:bg-ink-800/60"
                  )}
                >
                  <span className="flex-1 truncate">{opt}</span>
                  {active && <Check className="h-3.5 w-3.5 text-accent" />}
                </button>
              );
            })}
            {showCreate && (
              <button
                type="button"
                onMouseEnter={() => setCursor(filtered.length)}
                onClick={() => pick(query)}
                className={cn(
                  "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] font-mono text-left border-t border-ink-100 dark:border-ink-800/60 mt-1",
                  cursor === filtered.length
                    ? "bg-accent-soft dark:bg-accent/15 text-accent"
                    : "text-ink-600 dark:text-ink-300 hover:bg-ink-100/70 dark:hover:bg-ink-800/60"
                )}
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="truncate">
                  Add "<span className="font-semibold">{query.trim()}</span>"
                </span>
              </button>
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
