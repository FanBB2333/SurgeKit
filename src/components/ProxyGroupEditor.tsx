import { useState } from "react";
import type { ProxyGroupItem } from "../types";
import {
  GROUP_HINT_PARAMS,
  GROUP_TYPES,
  parseGroupRaw,
  serializeGroup,
} from "../proxy";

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
      {items.length === 0 && (
        <div className="card py-10 text-center text-ink-400 text-sm">暂无策略组</div>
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
          <div key={i} className="card p-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                className="input input-mono w-[220px] flex-none"
                value={it.name}
                placeholder="策略组名"
                onChange={(e) => update(i, { name: e.target.value })}
              />
              <span className="text-ink-400">=</span>
              {!showRaw ? (
                <select
                  className="input input-mono w-[140px] flex-none"
                  value={g.type}
                  onChange={(e) => writeStruct({ type: e.target.value })}
                >
                  {GROUP_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                  {!GROUP_TYPES.includes(g.type as any) && (
                    <option value={g.type}>{g.type}</option>
                  )}
                </select>
              ) : (
                <input
                  className="input input-mono flex-1"
                  value={it.raw}
                  onChange={(e) => update(i, { raw: e.target.value })}
                />
              )}
              <div className="flex-1" />
              <button
                className="btn-ghost h-8 px-2 text-xs text-ink-500 hover:text-accent flex-none"
                onClick={() => toggleRaw(i)}
              >
                {showRaw ? "结构化" : "原文"}
              </button>
              <button
                className="btn-ghost w-7 h-8 rounded-md text-ink-400 hover:text-red-500 flex-none"
                onClick={() => remove(i)}
              >
                ×
              </button>
            </div>

            {!showRaw && (
              <div className="pl-[232px] space-y-2.5">
                <div>
                  <div className="text-xs text-ink-500 mb-1.5">成员</div>
                  <div className="flex flex-wrap gap-1.5 items-center">
                    {g.members.map((m, mi) => (
                      <span
                        key={mi}
                        className={[
                          "inline-flex items-center gap-0.5 h-7 pl-2 pr-0.5 rounded-md text-sm font-mono",
                          unresolved.has(m)
                            ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/30"
                            : "bg-ink-100 text-ink-800 dark:bg-ink-800 dark:text-ink-100",
                        ].join(" ")}
                        title={unresolved.has(m) ? "未解析：在 Proxy 或 Proxy Group 中未定义" : undefined}
                      >
                        {m}
                        <button
                          className="w-5 h-5 rounded hover:bg-ink-200 dark:hover:bg-ink-700 text-ink-400 hover:text-ink-700 dark:hover:text-white text-xs"
                          onClick={() => moveMember(mi, -1)}
                          title="前移"
                        >
                          ←
                        </button>
                        <button
                          className="w-5 h-5 rounded hover:bg-ink-200 dark:hover:bg-ink-700 text-ink-400 hover:text-ink-700 dark:hover:text-white text-xs"
                          onClick={() => moveMember(mi, 1)}
                          title="后移"
                        >
                          →
                        </button>
                        <button
                          className="w-5 h-5 rounded hover:bg-red-100 dark:hover:bg-red-500/20 text-ink-400 hover:text-red-600"
                          onClick={() => removeMember(mi)}
                          title="移除"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      className="input input-mono w-[200px] h-7"
                      list={`policy-list-${i}`}
                      placeholder="+ 添加成员"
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
                    <div className="text-xs text-ink-500">参数</div>
                    {hintParams.length > 0 && (
                      <div className="flex gap-1 flex-wrap">
                        {hintParams.map((h) => (
                          <button
                            key={h}
                            className="chip hover:bg-accent-soft hover:text-accent cursor-pointer"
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
                          <input
                            className="input input-mono w-[160px]"
                            value={kv.key}
                            placeholder="url"
                            onChange={(e) => updateParam(pi, { key: e.target.value })}
                          />
                          <span className="text-ink-400">=</span>
                          <input
                            className="input input-mono flex-1"
                            value={kv.value}
                            placeholder="http://www.gstatic.com/generate_204"
                            onChange={(e) => updateParam(pi, { value: e.target.value })}
                          />
                          <button
                            className="btn-ghost w-6 h-6 rounded text-ink-400 hover:text-red-500"
                            onClick={() => removeParam(pi)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <button className="btn btn-ghost text-xs text-ink-500 mt-1" onClick={() => addParam()}>
                    + 自定义参数
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <button className="btn btn-ghost text-ink-500" onClick={add}>
        + 添加策略组
      </button>
    </div>
  );
}
