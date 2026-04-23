import { useMemo, useState } from "react";
import { RULE_TYPES, RuleItem } from "../types";
import { BulkImportDialog } from "./BulkImportDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowUp, ArrowDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  rules: RuleItem[];
  policies: string[];
  onChange: (rules: RuleItem[]) => void;
  highlightIndex?: number | null;
}

export function RulesEditor({ rules, policies, onChange, highlightIndex }: Props) {
  const [query, setQuery] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);

  const filtered = useMemo(() => {
    if (!query.trim()) return rules.map((r, i) => ({ r, i }));
    const q = query.toLowerCase();
    return rules
      .map((r, i) => ({ r, i }))
      .filter(
        ({ r }) =>
          r.type.toLowerCase().includes(q) ||
          r.value.toLowerCase().includes(q) ||
          r.policy.toLowerCase().includes(q)
      );
  }, [rules, query]);

  const update = (i: number, patch: Partial<RuleItem>) =>
    onChange(rules.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const remove = (i: number) => onChange(rules.filter((_, idx) => idx !== i));
  const add = () =>
    onChange([
      ...rules,
      {
        type: "DOMAIN-SUFFIX",
        value: "",
        policy: policies[0] ?? "DIRECT",
        options: [],
        comment: null,
      },
    ]);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= rules.length) return;
    const next = rules.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Input
          mono
          className="max-w-[280px]"
          placeholder="Search rules…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="text-xs text-ink-500">{rules.length} rule{rules.length !== 1 ? "s" : ""}</span>
        <div className="flex-1" />
        <Button variant="outline" size="sm" onClick={() => setBulkOpen(true)}>Bulk Import</Button>
        <Button variant="primary" size="sm" onClick={add}>+ Add Rule</Button>
      </div>

      <Card className="overflow-hidden">
        <div className="grid grid-cols-[36px_170px_minmax(120px,1fr)_140px_110px_84px] text-xs uppercase tracking-wider text-ink-500 px-3 py-2 border-b border-ink-100 dark:border-ink-800/60">
          <div>#</div>
          <div>Type</div>
          <div>Value</div>
          <div>Policy</div>
          <div>Options</div>
          <div></div>
        </div>
        {filtered.length === 0 && (
          <div className="py-10 text-center text-ink-400 text-sm">
            {rules.length === 0 ? "No rules yet — click \"+ Add Rule\" to get started" : "No matching rules"}
          </div>
        )}
        {filtered.map(({ r, i }) => {
          const isFinal = r.type === "FINAL";
          const isHit = highlightIndex === i;
          return (
            <div
              key={i}
              className={cn(
                "grid grid-cols-[36px_170px_minmax(120px,1fr)_140px_110px_84px] px-3 py-1.5 items-center gap-1",
                "border-t border-ink-100 dark:border-ink-800/60 transition-colors",
                isHit ? "bg-accent-soft dark:bg-accent/15" : "hover:bg-ink-100/50 dark:hover:bg-ink-800/30",
              )}
            >
              <div className="font-mono text-xs text-ink-400">{i + 1}</div>
              <Select value={r.type} onValueChange={(v) => update(i, { type: v })}>
                <SelectTrigger className="h-7 text-[13px] font-mono whitespace-nowrap [&>span]:truncate [&>span]:min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RULE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                mono
                className="h-7"
                value={r.value}
                disabled={isFinal}
                placeholder={isFinal ? "—" : "example.com / 10.0.0.0/8 / CN"}
                onChange={(e) => update(i, { value: e.target.value })}
              />
              <Input
                mono
                className="h-7"
                list="policy-list"
                value={r.policy}
                onChange={(e) => update(i, { policy: e.target.value })}
              />
              <Input
                mono
                className="h-7"
                value={r.options.join(",")}
                placeholder="no-resolve"
                onChange={(e) =>
                  update(i, {
                    options: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
              <div className="flex items-center justify-end gap-0.5 flex-none">
                <Button variant="ghost" size="icon" className="w-6 h-6 text-ink-400 hover:text-ink-700 hover:bg-ink-200/60 dark:hover:text-ink-100" onClick={() => move(i, -1)} title="Move up">
                  <ArrowUp className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" className="w-6 h-6 text-ink-400 hover:text-ink-700 hover:bg-ink-200/60 dark:hover:text-ink-100" onClick={() => move(i, 1)} title="Move down">
                  <ArrowDown className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" className="w-6 h-6 text-ink-400 hover:text-destructive hover:bg-destructive/10" onClick={() => remove(i)} title="Remove">
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
          );
        })}
      </Card>

      <datalist id="policy-list">
        {policies.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>

      <BulkImportDialog
        open={bulkOpen}
        defaultPolicy={policies[0] ?? "DIRECT"}
        policies={policies}
        onClose={() => setBulkOpen(false)}
        onImport={(items) => onChange([...rules, ...items])}
      />
    </div>
  );
}
