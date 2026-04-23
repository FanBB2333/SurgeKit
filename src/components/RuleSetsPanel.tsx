import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { loadRuleSet } from "../api";
import type { RuleItem } from "../types";
import { basename } from "../recent";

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
    <div className="card p-3 space-y-2">
      <div className="flex items-center gap-2">
        <div className="section-title">RULE-SET 绑定</div>
        <span className="text-xs text-ink-400">{bindings.length}/{referenced.length} 已加载</span>
      </div>
      <p className="text-xs text-ink-500">
        将外部规则集映射到本地 .list 文件，测试时会展开匹配。
      </p>
      <ul className="space-y-1.5">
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
                    <span className="text-xs text-red-500" title={b.error}>加载失败</span>
                  ) : (
                    <span className="text-xs text-ink-500">{b.rules.length} 条规则</span>
                  )}
                  <span className="text-xs text-ink-400 font-mono truncate max-w-[200px]" title={b.path}>
                    {basename(b.path)}
                  </span>
                  <button className="btn btn-ghost text-xs" onClick={() => setBinding(ref)}>
                    替换
                  </button>
                  <button
                    className="btn-ghost w-6 h-6 rounded text-ink-400 hover:text-red-500"
                    onClick={() => clear(ref)}
                    title="清除绑定"
                  >
                    ×
                  </button>
                </>
              ) : (
                <button className="btn btn-ghost text-xs text-accent" onClick={() => setBinding(ref)}>
                  加载 .list…
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
