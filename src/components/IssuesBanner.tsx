import { useState } from "react";
import type { Issue } from "../validate";

interface Props {
  issues: Issue[];
  scope?: Issue["scope"];
  onJumpToRule?: (i: number) => void;
}

export function IssuesBanner({ issues, scope, onJumpToRule }: Props) {
  const filtered = scope ? issues.filter((i) => i.scope === scope) : issues;
  const errors = filtered.filter((i) => i.level === "error");
  const warns = filtered.filter((i) => i.level === "warn");
  const [expanded, setExpanded] = useState(false);

  if (filtered.length === 0) return null;

  const toneBorder = errors.length
    ? "border-red-300 dark:border-red-500/40"
    : "border-amber-300 dark:border-amber-400/40";
  const toneBg = errors.length
    ? "bg-red-50/60 dark:bg-red-500/5"
    : "bg-amber-50/60 dark:bg-amber-400/5";

  return (
    <div className={`card ${toneBorder} ${toneBg} p-3`}>
      <button
        className="w-full flex items-center gap-2 text-left"
        onClick={() => setExpanded((v) => !v)}
      >
        <span className="text-sm font-medium">
          {errors.length > 0 && (
            <span className="text-red-600 dark:text-red-400">
              {errors.length} 个错误
            </span>
          )}
          {errors.length > 0 && warns.length > 0 && <span className="text-ink-400"> · </span>}
          {warns.length > 0 && (
            <span className="text-amber-600 dark:text-amber-400">
              {warns.length} 个警告
            </span>
          )}
        </span>
        <div className="flex-1" />
        <span className="text-xs text-ink-400">{expanded ? "收起" : "展开"}</span>
      </button>
      {expanded && (
        <ul className="mt-2 space-y-1 text-sm">
          {filtered.map((issue, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span
                className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-none ${
                  issue.level === "error" ? "bg-red-500" : "bg-amber-500"
                }`}
              />
              <span className="flex-1 text-ink-700 dark:text-ink-300">{issue.message}</span>
              {issue.scope === "rule" && issue.index !== undefined && onJumpToRule && (
                <button
                  className="text-xs text-accent hover:underline"
                  onClick={() => onJumpToRule(issue.index!)}
                >
                  定位
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
