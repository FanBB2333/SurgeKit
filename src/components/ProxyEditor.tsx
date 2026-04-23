import { useState } from "react";
import type { ProxyItem } from "../types";
import {
  parseProxyRaw,
  PROXY_TYPES,
  serializeProxy,
} from "../proxy";

interface Props {
  items: ProxyItem[];
  onChange: (items: ProxyItem[]) => void;
}

export function ProxyEditor({ items, onChange }: Props) {
  const [rawMode, setRawMode] = useState<Set<number>>(new Set());

  const update = (i: number, patch: Partial<ProxyItem>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const add = () =>
    onChange([
      ...items,
      { name: "", raw: "ss, example.com, 443, encrypt-method=aes-256-gcm, password=" },
    ]);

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
        <div className="card py-10 text-center text-ink-400 text-sm">暂无节点</div>
      )}
      {items.map((it, i) => {
        const p = parseProxyRaw(it.raw);
        const showRaw = rawMode.has(i);
        const standalone = p.type === "direct" || p.type === "reject";
        const writeStruct = (patch: Partial<typeof p>) => {
          const next = { ...p, ...patch };
          update(i, { raw: serializeProxy(next) });
        };
        const updateParam = (pi: number, patch: Partial<{ key: string; value: string }>) => {
          const params = p.params.map((kv, idx) =>
            idx === pi ? { ...kv, ...patch } : kv
          );
          writeStruct({ params });
        };
        const removeParam = (pi: number) =>
          writeStruct({ params: p.params.filter((_, idx) => idx !== pi) });
        const addParam = () =>
          writeStruct({ params: [...p.params, { key: "", value: "" }] });

        return (
          <div key={i} className="card p-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                className="input input-mono w-[220px] flex-none"
                value={it.name}
                placeholder="节点名"
                onChange={(e) => update(i, { name: e.target.value })}
              />
              <span className="text-ink-400">=</span>
              {!showRaw ? (
                <>
                  <select
                    className="input input-mono w-[140px] flex-none"
                    value={p.type}
                    onChange={(e) => writeStruct({ type: e.target.value })}
                  >
                    {PROXY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                    {!PROXY_TYPES.includes(p.type as any) && (
                      <option value={p.type}>{p.type}</option>
                    )}
                  </select>
                  {!standalone && (
                    <>
                      <input
                        className="input input-mono flex-1 min-w-0"
                        value={p.host}
                        placeholder="example.com"
                        onChange={(e) => writeStruct({ host: e.target.value })}
                      />
                      <input
                        className="input input-mono w-[80px] flex-none"
                        value={p.port}
                        placeholder="443"
                        onChange={(e) => writeStruct({ port: e.target.value })}
                      />
                    </>
                  )}
                  {standalone && <div className="flex-1 text-ink-400 text-sm">无需 host/port</div>}
                </>
              ) : (
                <input
                  className="input input-mono flex-1"
                  value={it.raw}
                  onChange={(e) => update(i, { raw: e.target.value })}
                />
              )}
              <button
                className="btn-ghost h-8 px-2 text-xs text-ink-500 hover:text-accent flex-none"
                onClick={() => toggleRaw(i)}
                title="切换原文编辑"
              >
                {showRaw ? "结构化" : "原文"}
              </button>
              <button
                className="btn-ghost w-7 h-8 rounded-md text-ink-400 hover:text-red-500 flex-none"
                onClick={() => remove(i)}
                title="删除"
              >
                ×
              </button>
            </div>

            {!showRaw && !standalone && (
              <div className="pl-[232px] space-y-1.5">
                {p.params.map((kv, pi) => (
                  <div key={pi} className="flex items-center gap-1.5">
                    <input
                      className="input input-mono w-[160px]"
                      value={kv.key}
                      placeholder="encrypt-method"
                      onChange={(e) => updateParam(pi, { key: e.target.value })}
                    />
                    <span className="text-ink-400">=</span>
                    <input
                      className="input input-mono flex-1"
                      value={kv.value}
                      placeholder="aes-256-gcm"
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
                <button className="btn btn-ghost text-xs text-ink-500" onClick={addParam}>
                  + 参数
                </button>
              </div>
            )}
          </div>
        );
      })}
      <button className="btn btn-ghost text-ink-500" onClick={add}>
        + 添加节点
      </button>
    </div>
  );
}
