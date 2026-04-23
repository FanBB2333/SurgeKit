import { useEffect, useState } from "react";
import { parseConf } from "../api";
import type { RuleItem } from "../types";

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[680px] max-w-[92vw] max-h-[85vh] card shadow-pop flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-ink-100 dark:border-ink-800/60 flex items-center gap-2">
          <div className="text-base font-semibold">批量导入规则</div>
          <div className="flex-1" />
          <button
            className="btn-ghost w-7 h-7 rounded text-ink-400 hover:text-ink-800 dark:hover:text-white"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="px-4 py-3 space-y-2 overflow-auto">
          <div className="text-xs text-ink-500">
            每行一条规则，可省略 policy — 缺失时使用下方默认 policy。支持 <span className="chip">#</span> / <span className="chip">//</span> 注释与空行。
          </div>
          <textarea
            className="input input-mono w-full h-40 !py-2 resize-none"
            placeholder={[
              "DOMAIN-SUFFIX,github.com",
              "DOMAIN-KEYWORD,cloudflare",
              "IP-CIDR,10.0.0.0/8,no-resolve",
              "# 注释会被忽略",
            ].join("\n")}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-500">默认 policy</span>
            <input
              className="input input-mono w-[180px] h-7"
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
              {parsing ? "解析中…" : `${preview.length} 条有效`}
              {skipped > 0 && <span className="text-amber-600"> · {skipped} 条跳过</span>}
            </span>
          </div>
          {error && <div className="text-xs text-red-500">{error}</div>}

          {preview.length > 0 && (
            <div className="card max-h-60 overflow-auto mt-2">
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
                  仅预览前 80 条，共 {preview.length} 条
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-ink-100 dark:border-ink-800/60 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={onClose}>取消</button>
          <button
            className="btn btn-primary"
            disabled={preview.length === 0}
            onClick={() => {
              onImport(preview);
              onClose();
            }}
          >
            追加 {preview.length} 条
          </button>
        </div>
      </div>
    </div>
  );
}
