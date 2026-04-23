import { useEffect, useState } from "react";
import { parseConf } from "../api";
import type { RuleItem } from "../types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

interface Props {
  open: boolean;
  defaultPolicy: string;
  policies: string[];
  onClose: () => void;
  onImport: (rules: RuleItem[]) => void;
}

/**
 * Accept a block of text where each line is a Surge rule (with or without
 * policy). Lines missing a policy get the chosen default policy filled in.
 * Comments and blank lines are skipped.
 */
export function BulkImportDialog({ open, defaultPolicy, policies, onClose, onImport }: Props) {
  const [text, setText] = useState("");
  const [policy, setPolicy] = useState(defaultPolicy);
  const [preview, setPreview] = useState<RuleItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);

  useEffect(() => {
    if (open) {
      setText("");
      setPreview([]);
      setError(null);
      setPolicy(defaultPolicy);
    }
  }, [open, defaultPolicy]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const run = async () => {
      if (!text.trim()) {
        setPreview([]);
        setError(null);
        return;
      }
      setParsing(true);
      try {
        // Build a synthetic [Rule] block; lines lacking a policy get appended one
        const lines = text
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith("#") && !l.startsWith("//"));
        const normalized = lines.map((l) => {
          const parts = l.split(",").map((s) => s.trim());
          if (parts[0]?.toUpperCase() === "FINAL") {
            // FINAL,<policy>
            if (parts.length >= 2) return l;
            return `FINAL,${policy}`;
          }
          // Heuristic: if last token looks like a known policy or an option, keep as-is.
          // If total tokens < 3, append policy.
          if (parts.length < 3) {
            return `${l},${policy}`;
          }
          // If the third token is a known Surge option (e.g. "no-resolve"), the
          // policy is missing in slot 3.
          const options = new Set([
            "no-resolve",
            "force-remote-dns",
            "dns-failed",
            "extended-matching",
          ]);
          if (options.has(parts[2])) {
            const head = parts.slice(0, 2).join(",");
            const tail = parts.slice(2).join(",");
            return `${head},${policy},${tail}`;
          }
          return l;
        });
        const synth = `[Rule]\n${normalized.join("\n")}\n`;
        const cfg = await parseConf(synth);
        if (!cancelled) {
          setPreview(cfg.rule);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(String(e));
      } finally {
        if (!cancelled) setParsing(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [text, policy, open]);

  if (!open) return null;

  const skipped = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && !l.startsWith("//")).length - preview.length;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="w-[680px] max-w-[92vw] max-h-[85vh] flex flex-col gap-0 p-0 overflow-hidden">
        <DialogHeader className="px-5 py-4 border-b border-ink-100 dark:border-ink-800/60">
          <DialogTitle>Bulk Import Rules</DialogTitle>
          <DialogDescription>
            One rule per line. Policy can be omitted — missing policies will use the default below. Supports <code className="text-xs bg-ink-100 dark:bg-ink-800 px-1 rounded">#</code> / <code className="text-xs bg-ink-100 dark:bg-ink-800 px-1 rounded">//</code> comments and blank lines.
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 py-4 space-y-3 overflow-auto flex-1">
          <Textarea
            className="font-mono text-[13px] h-40 resize-none"
            placeholder={[
              "DOMAIN-SUFFIX,github.com",
              "DOMAIN-KEYWORD,cloudflare",
              "IP-CIDR,10.0.0.0/8,no-resolve",
              "# comments are ignored",
            ].join("\n")}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-500">Default policy</span>
            <Input
              mono
              className="w-[180px] h-7"
              list="bulk-policy-list"
              value={policy}
              onChange={(e) => setPolicy(e.target.value)}
            />
            <datalist id="bulk-policy-list">
              {policies.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            <div className="flex-1" />
            <span className="text-xs text-ink-500">
              {parsing ? "Parsing…" : `${preview.length} valid`}
              {skipped > 0 && <span className="text-amber-600"> · {skipped} skipped</span>}
            </span>
          </div>
          {error && <div className="text-xs text-red-500">{error}</div>}

          {preview.length > 0 && (
            <Card className="max-h-60 overflow-auto">
              <table className="w-full text-xs font-mono">
                <thead className="bg-ink-50 dark:bg-ink-800/40 text-ink-500 text-[11px] uppercase">
                  <tr>
                    <th className="text-left px-3 py-1.5">Type</th>
                    <th className="text-left px-3 py-1.5">Value</th>
                    <th className="text-left px-3 py-1.5">Policy</th>
                    <th className="text-left px-3 py-1.5">Opts</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 80).map((r, i) => (
                    <tr key={i} className="border-t border-ink-100 dark:border-ink-800/60">
                      <td className="px-3 py-1 text-accent">{r.type}</td>
                      <td className="px-3 py-1">{r.value}</td>
                      <td className="px-3 py-1">{r.policy}</td>
                      <td className="px-3 py-1 text-ink-500">{r.options.join(",")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.length > 80 && (
                <div className="px-3 py-1.5 text-[11px] text-ink-400 border-t border-ink-100 dark:border-ink-800/60">
                  Showing first 80 of {preview.length} rules
                </div>
              )}
            </Card>
          )}
        </div>

        <DialogFooter className="px-5 py-3 border-t border-ink-100 dark:border-ink-800/60">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={preview.length === 0}
            onClick={() => {
              onImport(preview);
              onClose();
            }}
          >
            Append {preview.length} rule{preview.length !== 1 ? "s" : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
