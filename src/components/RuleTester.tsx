import { useState } from "react";
import { testRules } from "../api";
import { MatchResult, RuleItem } from "../types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RuleTestFlow } from "./RuleTestFlow";
import { GitBranch, List } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  rules: RuleItem[];
  ruleSets?: Record<string, RuleItem[]>;
  onJumpTo: (index: number) => void;
}

const PRESETS = [
  "https://www.google.com/search?q=x",
  "https://www.apple.com port:443",
  "www.netflix.com process:Safari",
  "192.168.1.23",
  "2001:4860:4860::8888",
  "https://api.example.com port:443 protocol:tls",
  "geoip:CN",
];

const TOKEN_HINTS: { token: string; desc: string }[] = [
  { token: "port:443", desc: "Destination port (DEST-PORT)" },
  { token: "protocol:tls", desc: "Protocol (PROTOCOL)" },
  { token: "process:Safari", desc: "Process name (PROCESS-NAME)" },
  { token: "ua:Mozilla/5.0", desc: "User-Agent" },
  { token: "geoip:CN", desc: "GeoIP tag" },
];

export function RuleTester({ rules, ruleSets, onJumpTo }: Props) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [history, setHistory] = useState<{ q: string; r: MatchResult }[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [view, setView] = useState<"summary" | "flow">(
    () => (localStorage.getItem("surgekit.tester.view") as "summary" | "flow") || "summary"
  );
  const setViewPersist = (v: "summary" | "flow") => {
    setView(v);
    localStorage.setItem("surgekit.tester.view", v);
  };

  const run = async (value?: string) => {
    const q = (value ?? input).trim();
    if (!q) return;
    const r = await testRules(rules, q, ruleSets);
    setResult(r);
    setHistory((h) => [{ q, r }, ...h].slice(0, 8));
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Rule Tester</CardTitle>
          <div className="flex-1" />
          <div className="inline-flex items-center rounded-md border border-ink-200 dark:border-ink-800 bg-ink-50/60 dark:bg-ink-900/40 overflow-hidden mr-1">
            <button
              type="button"
              onClick={() => setViewPersist("summary")}
              className={cn(
                "flex items-center gap-1 px-2 h-7 text-[11px] font-medium transition-colors",
                view === "summary"
                  ? "bg-accent text-white"
                  : "text-ink-500 hover:text-ink-700 dark:hover:text-ink-200"
              )}
              title="Compact result"
            >
              <List className="h-3 w-3" />
              Summary
            </button>
            <button
              type="button"
              onClick={() => setViewPersist("flow")}
              className={cn(
                "flex items-center gap-1 px-2 h-7 text-[11px] font-medium transition-colors",
                view === "flow"
                  ? "bg-accent text-white"
                  : "text-ink-500 hover:text-ink-700 dark:hover:text-ink-200"
              )}
              title="Node & branch visualization"
            >
              <GitBranch className="h-3 w-3" />
              Flow
            </button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHint((v) => !v)}
          >
            {showHint ? "Hide syntax" : "Syntax help"}
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input
              mono
              className="flex-1"
              placeholder="Domain, URL, IPv4/IPv6, or append port: protocol: process: ua: geoip:"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") run();
              }}
            />
            <Button variant="primary" onClick={() => run()}>Test</Button>
          </div>

          {showHint && (
            <div className="border-t border-ink-100 dark:border-ink-800/60 pt-3 space-y-1.5 text-xs">
              <div className="text-ink-500">Tokens can be combined, e.g. <span className="font-mono text-ink-700 dark:text-ink-200">https://x.com port:443 process:curl</span></div>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-1 mt-1">
                {TOKEN_HINTS.map((h) => (
                  <li key={h.token} className="flex gap-2">
                    <Badge variant="default" className="font-mono">{h.token}</Badge>
                    <span className="text-ink-500">{h.desc}</span>
                  </li>
                ))}
              </ul>
              <div className="text-ink-400 pt-1">Note: RULE-SET rules cannot be evaluated locally and will be skipped.</div>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                className="inline-flex items-center rounded px-1.5 h-5 text-[11px] font-medium font-mono bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200 hover:bg-ink-200 dark:hover:bg-ink-700 cursor-pointer"
                onClick={() => {
                  setInput(p);
                  run(p);
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {result && view === "flow" && (
        <Card>
          <CardHeader>
            <CardTitle>Match Flow</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <RuleTestFlow
              rules={rules}
              result={result}
              ruleSets={ruleSets}
              onJumpTo={onJumpTo}
            />
          </CardContent>
        </Card>
      )}

      {result && view === "summary" && (
        <Card className={result.matched ? "border-accent/40" : "border-amber-400/60"}>
          <CardContent className="pt-3">
            {result.matched && result.rule ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="accent">MATCH</Badge>
                <span className="text-xs text-ink-500">#{(result.index ?? 0) + 1}</span>
                <div className="flex-1" />
                {result.index !== null && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-accent"
                    onClick={() => onJumpTo(result.index as number)}
                  >
                    Jump to rule →
                  </Button>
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
              <div className="text-xs text-ink-500">Reason: {result.reason}</div>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="warning">NO MATCH</Badge>
              </div>
              <div className="text-sm text-ink-500">{result.reason}</div>
            </div>
          )}
          </CardContent>
        </Card>
      )}

      {history.length > 1 && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Recent Tests</CardTitle>
          </CardHeader>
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
                  <span className="text-xs text-amber-600">No match</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
