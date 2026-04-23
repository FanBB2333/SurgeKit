import { useState } from "react";
import type { ProxyGroupItem } from "../types";
import {
  GROUP_HINT_PARAMS,
  GROUP_TYPES,
  parseGroupRaw,
  serializeGroup,
} from "../proxy";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, ArrowLeft, ArrowRight, Code2, AlignLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  items: ProxyGroupItem[];
  availablePolicies: string[];
  onChange: (items: ProxyGroupItem[]) => void;
}

export function ProxyGroupEditor({ items, availablePolicies, onChange }: Props) {
  const [rawMode, setRawMode] = useState<Set<number>>(new Set());
  const [newMember, setNewMember] = useState<Record<number, string>>({});

  const update = (i: number, patch: Partial<ProxyGroupItem>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const add = () =>
    onChange([...items, { name: "", raw: "select, DIRECT" }]);

  const toggleRaw = (i: number) => {
    setRawMode((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  return (
    <div className="space-y-2">
      <div className="text-[12px] text-ink-500 leading-relaxed bg-ink-100/50 dark:bg-ink-900/40 border border-ink-200/60 dark:border-ink-800/60 rounded-md px-3 py-2">
        A policy group bundles proxies (or other groups) and decides which to use.
        <b> select</b> = manual switch · <b>url-test</b> = pick lowest latency ·
        <b> fallback</b> = use first reachable · <b>load-balance</b> = round-robin.
        <b> Members</b> are the candidate policies; <b>Parameters</b> tune behaviour
        (e.g. <code>url</code>, <code>interval</code>, <code>tolerance</code>).
      </div>
      {items.length === 0 && (
        <Card className="py-10 text-center text-ink-400 text-sm">No policy groups yet</Card>
      )}
      {items.map((it, i) => {
        const g = parseGroupRaw(it.raw);
        const showRaw = rawMode.has(i);
        const writeStruct = (patch: Partial<typeof g>) => {
          const next = { ...g, ...patch };
          update(i, { raw: serializeGroup(next) });
        };
        const addMember = (name: string) => {
          const trimmed = name.trim();
          if (!trimmed) return;
          if (g.members.includes(trimmed)) return;
          writeStruct({ members: [...g.members, trimmed] });
          setNewMember((m) => ({ ...m, [i]: "" }));
        };
        const removeMember = (mi: number) =>
          writeStruct({ members: g.members.filter((_, idx) => idx !== mi) });
        const moveMember = (mi: number, dir: -1 | 1) => {
          const mj = mi + dir;
          if (mj < 0 || mj >= g.members.length) return;
          const next = g.members.slice();
          [next[mi], next[mj]] = [next[mj], next[mi]];
          writeStruct({ members: next });
        };
        const updateParam = (pi: number, patch: Partial<{ key: string; value: string }>) => {
          const params = g.params.map((kv, idx) =>
            idx === pi ? { ...kv, ...patch } : kv
          );
          writeStruct({ params });
        };
        const removeParam = (pi: number) =>
          writeStruct({ params: g.params.filter((_, idx) => idx !== pi) });
        const addParam = (key = "") =>
          writeStruct({ params: [...g.params, { key, value: "" }] });
        const hintParams = (GROUP_HINT_PARAMS[g.type] ?? []).filter(
          (h) => !g.params.some((p) => p.key === h)
        );

        const unresolved = new Set(
          g.members.filter((m) => !availablePolicies.includes(m))
        );

        return (
          <Card key={i} className="p-3 space-y-2.5">
            {!showRaw && (
              <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-wider text-ink-400 font-medium">
                <span className="w-[220px] flex-none">Name</span>
                <span className="w-[14px] flex-none" />
                <span className="w-[140px] flex-none">Type</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Input
                mono
                className="w-[220px] flex-none"
                value={it.name}
                placeholder="group name"
                onChange={(e) => update(i, { name: e.target.value })}
              />
              <span className="text-ink-400">=</span>
              {!showRaw ? (
                <Select value={g.type} onValueChange={(v) => writeStruct({ type: v })}>
                  <SelectTrigger className="w-[140px] flex-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GROUP_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                    {!GROUP_TYPES.includes(g.type as never) && (
                      <SelectItem value={g.type}>{g.type}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  mono
                  className="flex-1"
                  value={it.raw}
                  onChange={(e) => update(i, { raw: e.target.value })}
                />
              )}
              <div className="flex-1" />
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-ink-500 hover:text-accent flex-none"
                onClick={() => toggleRaw(i)}
              >
                {showRaw ? <AlignLeft className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
                {showRaw ? "Structured" : "Raw"}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="w-7 h-8 text-ink-400 hover:text-destructive hover:bg-destructive/10 flex-none"
                onClick={() => remove(i)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            {!showRaw && (
              <div className="pl-[232px] space-y-2.5">
                <div>
                  <div className="text-xs text-ink-500 mb-1.5">Members</div>
                  <div className="flex flex-wrap gap-1.5 items-center">
                    {g.members.map((m, mi) => (
                      <span
                        key={mi}
                        className={cn(
                          "inline-flex items-center gap-0.5 h-7 pl-2 pr-0.5 rounded-md text-sm font-mono",
                          unresolved.has(m)
                            ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/30"
                            : "bg-ink-100 text-ink-800 dark:bg-ink-800 dark:text-ink-100"
                        )}
                        title={unresolved.has(m) ? "Unresolved: not defined in Proxy or Proxy Group" : undefined}
                      >
                        {m}
                        <button
                          className="w-5 h-5 rounded hover:bg-ink-200 dark:hover:bg-ink-700 text-ink-400 hover:text-ink-700 dark:hover:text-white flex items-center justify-center"
                          onClick={() => moveMember(mi, -1)}
                          title="Move left"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          className="w-5 h-5 rounded hover:bg-ink-200 dark:hover:bg-ink-700 text-ink-400 hover:text-ink-700 dark:hover:text-white flex items-center justify-center"
                          onClick={() => moveMember(mi, 1)}
                          title="Move right"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          className="w-5 h-5 rounded hover:bg-red-100 dark:hover:bg-red-500/20 text-ink-400 hover:text-red-600 flex items-center justify-center"
                          onClick={() => removeMember(mi)}
                          title="Remove"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <Input
                      mono
                      className="w-[200px] h-7"
                      list={`policy-list-${i}`}
                      placeholder="+ Add member"
                      value={newMember[i] ?? ""}
                      onChange={(e) => setNewMember((m) => ({ ...m, [i]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          addMember(newMember[i] ?? "");
                        }
                      }}
                      onBlur={() => {
                        if ((newMember[i] ?? "").trim()) addMember(newMember[i] ?? "");
                      }}
                    />
                    <datalist id={`policy-list-${i}`}>
                      {availablePolicies
                        .filter((p) => !g.members.includes(p))
                        .map((p) => (
                          <option key={p} value={p} />
                        ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="text-xs text-ink-500">Parameters</div>
                    {hintParams.length > 0 && (
                      <div className="flex gap-1 flex-wrap">
                        {hintParams.map((h) => (
                          <button
                            key={h}
                            className="inline-flex items-center rounded px-1.5 h-5 text-[11px] font-medium font-mono bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200 hover:bg-accent-soft hover:text-accent cursor-pointer"
                            onClick={() => addParam(h)}
                          >
                            + {h}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {g.params.length > 0 && (
                    <div className="space-y-1.5">
                      {g.params.map((kv, pi) => (
                        <div key={pi} className="flex items-center gap-1.5">
                          <Input
                            mono
                            className="w-[160px]"
                            value={kv.key}
                            placeholder="url"
                            onChange={(e) => updateParam(pi, { key: e.target.value })}
                          />
                          <span className="text-ink-400">=</span>
                          <Input
                            mono
                            className="flex-1"
                            value={kv.value}
                            placeholder="http://www.gstatic.com/generate_204"
                            onChange={(e) => updateParam(pi, { value: e.target.value })}
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="w-6 h-6 text-ink-400 hover:text-destructive hover:bg-destructive/10"
                            onClick={() => removeParam(pi)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  <Button variant="ghost" size="sm" className="text-xs text-ink-500 mt-1" onClick={() => addParam()}>
                    + Custom parameter
                  </Button>
                </div>
              </div>
            )}
          </Card>
        );
      })}
      <Button variant="ghost" className="text-ink-500" onClick={add}>
        + Add Policy Group
      </Button>
    </div>
  );
}
