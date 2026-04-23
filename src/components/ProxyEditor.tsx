import { useState } from "react";
import type { ProxyItem } from "../types";
import {
  parseProxyRaw,
  PROXY_TYPES,
  serializeProxy,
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
import { X, Code2, AlignLeft } from "lucide-react";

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
      <div className="text-[12px] text-ink-500 leading-relaxed bg-ink-100/50 dark:bg-ink-900/40 border border-ink-200/60 dark:border-ink-800/60 rounded-md px-3 py-2">
        Each row defines one proxy server. <b>Name</b> is the identifier used in rules
        and groups. <b>Type</b> is the protocol (ss / vmess / trojan / http…). <b>Server</b>
        and <b>Port</b> are the upstream endpoint. The list below holds protocol-specific
        <b> parameters</b> as <code>key=value</code> pairs.
      </div>
      {items.length === 0 && (
        <Card className="py-10 text-center text-ink-400 text-sm">No proxies yet</Card>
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
          <Card key={i} className="p-3 space-y-2.5">
            {!showRaw && (
              <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-wider text-ink-400 font-medium">
                <span className="w-[220px] flex-none">Name</span>
                <span className="w-[14px] flex-none" />
                <span className="w-[140px] flex-none">Type</span>
                {!standalone && (
                  <>
                    <span className="flex-1 min-w-0">Server</span>
                    <span className="w-[80px] flex-none">Port</span>
                  </>
                )}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Input
                mono
                className="w-[220px] flex-none"
                value={it.name}
                placeholder="proxy name"
                onChange={(e) => update(i, { name: e.target.value })}
              />
              <span className="text-ink-400">=</span>
              {!showRaw ? (
                <>
                  <Select value={p.type} onValueChange={(v) => writeStruct({ type: v })}>
                    <SelectTrigger className="w-[140px] flex-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROXY_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                      {!PROXY_TYPES.includes(p.type as never) && (
                        <SelectItem value={p.type}>{p.type}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  {!standalone && (
                    <>
                      <Input
                        mono
                        className="flex-1 min-w-0"
                        value={p.host}
                        placeholder="example.com"
                        onChange={(e) => writeStruct({ host: e.target.value })}
                      />
                      <Input
                        mono
                        className="w-[80px] flex-none"
                        value={p.port}
                        placeholder="443"
                        onChange={(e) => writeStruct({ port: e.target.value })}
                      />
                    </>
                  )}
                  {standalone && <div className="flex-1 text-ink-400 text-sm">No host/port needed</div>}
                </>
              ) : (
                <Input
                  mono
                  className="flex-1"
                  value={it.raw}
                  onChange={(e) => update(i, { raw: e.target.value })}
                />
              )}
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-ink-500 hover:text-accent flex-none"
                onClick={() => toggleRaw(i)}
                title="Toggle raw edit"
              >
                {showRaw ? <AlignLeft className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
                {showRaw ? "Structured" : "Raw"}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-ink-400 hover:text-destructive hover:bg-destructive/10 w-7 h-8 flex-none"
                onClick={() => remove(i)}
                title="Remove"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            {!showRaw && !standalone && (
              <div className="pl-[232px] space-y-1.5">
                <div className="text-[10.5px] uppercase tracking-wider text-ink-400 font-medium">
                  Parameters
                </div>
                {p.params.map((kv, pi) => (
                  <div key={pi} className="flex items-center gap-1.5">
                    <Input
                      mono
                      className="w-[160px]"
                      value={kv.key}
                      placeholder="encrypt-method"
                      onChange={(e) => updateParam(pi, { key: e.target.value })}
                    />
                    <span className="text-ink-400">=</span>
                    <Input
                      mono
                      className="flex-1"
                      value={kv.value}
                      placeholder="aes-256-gcm"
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
                <Button variant="ghost" size="sm" className="text-xs text-ink-500" onClick={addParam}>
                  + Add parameter
                </Button>
              </div>
            )}
          </Card>
        );
      })}
      <Button variant="ghost" className="text-ink-500" onClick={add}>
        + Add Proxy
      </Button>
    </div>
  );
}
