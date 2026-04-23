import { useState } from "react";
import { testRules } from "../api";
import { MatchResult, RuleItem } from "../types";

interface Props {
  rules: RuleItem[];
  onJumpTo: (index: number) => void;
}

const PRESETS = [
  "https://www.google.com/search?q=x",
  "https://www.apple.com",
  "https://www.netflix.com",
  "192.168.1.23",
  "8.8.8.8",
];

export function RuleTester({ rules, onJumpTo }: Props) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [history, setHistory] = useState<{ q: string; r: MatchResult }[]>([]);

  const run = async (value?: string) => {
    const q = (value ?? input).trim();
    if (!q) return;
    const r = await testRules(rules, q);
    setResult(r);
    setHistory((h) => [{ q, r }, ...h].slice(0, 8));
  };

  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-3">
        <div className="section-title">规则测试</div>
        <div className="flex gap-2">
          <input
            className="input input-mono flex-1"
            placeholder="输入域名、URL 或 IP，如 www.github.com"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") run();
            }}
          />
          <button className="btn btn-primary" onClick={() => run()}>测试</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              className="chip hover:bg-ink-200 dark:hover:bg-ink-700 cursor-pointer"
              onClick={() => {
                setInput(p);
                run(p);
              }}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {result && (
        <div className={["card p-4", result.matched ? "border-accent/40" : "border-amber-400/60"].join(" ")}>
          {result.matched && result.rule ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="chip chip-accent">MATCH</span>
                <span className="text-xs text-ink-500">#{(result.index ?? 0) + 1}</span>
                <div className="flex-1" />
                {result.index !== null && (
                  <button
                    className="btn btn-ghost text-accent"
                    onClick={() => onJumpTo(result.index as number)}
                  >
                    在规则中定位 →
                  </button>
                )}
              </div>
              <div className="font-mono text-sm">
                <span className="text-accent">{result.rule.type}</span>
                {result.rule.type !== "FINAL" && (
                  <>
                    <span className="text-ink-400">, </span>
                    <span>{result.rule.value}</span>
                  </>
                )}
                <span className="text-ink-400">, </span>
                <span className="font-semibold">{result.rule.policy}</span>
                {result.rule.options.length > 0 && (
                  <>
                    <span className="text-ink-400">, </span>
                    <span className="text-ink-500">{result.rule.options.join(",")}</span>
                  </>
                )}
              </div>
              <div className="text-xs text-ink-500">原因: {result.reason}</div>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="chip bg-amber-100 text-amber-700">NO MATCH</span>
              </div>
              <div className="text-sm text-ink-500">{result.reason}</div>
            </div>
          )}
        </div>
      )}

      {history.length > 1 && (
        <div className="card overflow-hidden">
          <div className="section-title px-3 py-2 border-b border-ink-100 dark:border-ink-800/60">
            最近测试
          </div>
          <ul className="text-sm">
            {history.slice(1).map((h, idx) => (
              <li
                key={idx}
                className="flex items-center gap-2 px-3 py-2 border-t border-ink-100 dark:border-ink-800/60 first:border-t-0"
              >
                <span className="font-mono text-ink-700 dark:text-ink-200 flex-1 truncate">{h.q}</span>
                {h.r.matched && h.r.rule ? (
                  <span className="text-xs text-accent">
                    → {h.r.rule.policy} <span className="text-ink-400">({h.r.rule.type})</span>
                  </span>
                ) : (
                  <span className="text-xs text-amber-600">未匹配</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
