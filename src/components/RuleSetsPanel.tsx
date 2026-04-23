import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { loadRuleSet } from "../api";
import type { RuleItem } from "../types";
import { basename } from "../recent";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

export interface RuleSetBinding {
  /** The value of the RULE-SET rule (e.g. "SYSTEM" or "https://..." or a path). */
  ref: string;
  /** Local file path mapped to this ref. */
  path: string;
  /** Parsed sub-rules. */
  rules: RuleItem[];
  /** Human error if load failed. */
  error?: string;
}

interface Props {
  referenced: string[];
  bindings: RuleSetBinding[];
  onChange: (bindings: RuleSetBinding[]) => void;
}

export function RuleSetsPanel({ referenced, bindings, onChange }: Props) {
  if (referenced.length === 0) return null;

  const bindFor = (ref: string) => bindings.find((b) => b.ref === ref);

  const setBinding = async (ref: string) => {
    const selected = await openDialog({
      multiple: false,
      filters: [{ name: "Rule Set", extensions: ["list", "txt", "conf"] }],
    });
    if (typeof selected !== "string") return;
    try {
      const rules = await loadRuleSet(selected);
      const next = [...bindings.filter((b) => b.ref !== ref), { ref, path: selected, rules }];
      onChange(next);
    } catch (e) {
      const next = [
        ...bindings.filter((b) => b.ref !== ref),
        { ref, path: selected, rules: [], error: String(e) },
      ];
      onChange(next);
    }
  };

  const clear = (ref: string) => onChange(bindings.filter((b) => b.ref !== ref));

  return (
    <Card>
      <CardHeader>
        <CardTitle>RULE-SET Bindings</CardTitle>
        <Badge variant="default" className="ml-1">
          {bindings.length}/{referenced.length} loaded
        </Badge>
      </CardHeader>
      <CardContent className="space-y-1">
        <p className="text-xs text-ink-500 pb-1">
          Map external rule sets to local .list files for local matching during tests.
        </p>
        <ul className="space-y-0">
          {referenced.map((ref) => {
            const b = bindFor(ref);
            return (
              <li
                key={ref}
                className="flex items-center gap-2 py-1.5 border-t border-ink-100 dark:border-ink-800/60 first:border-t-0"
              >
                <code className="text-xs font-mono text-ink-700 dark:text-ink-200 truncate max-w-[260px]">
                  {ref}
                </code>
                <div className="flex-1" />
                {b ? (
                  <>
                    {b.error ? (
                      <span className="text-xs text-red-500" title={b.error}>Load failed</span>
                    ) : (
                      <span className="text-xs text-ink-500">{b.rules.length} rules</span>
                    )}
                    <span className="text-xs text-ink-400 font-mono truncate max-w-[200px]" title={b.path}>
                      {basename(b.path)}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => setBinding(ref)}>Replace</Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-6 h-6 text-ink-400 hover:text-red-500"
                      onClick={() => clear(ref)}
                      title="Clear binding"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </>
                ) : (
                  <Button variant="ghost" size="sm" className="text-accent" onClick={() => setBinding(ref)}>
                    Load .list…
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
