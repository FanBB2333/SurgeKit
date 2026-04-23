import { useState } from "react";
import type { Issue } from "../validate";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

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

  return (
    <Card
      className={cn(
        "border",
        errors.length
          ? "border-red-300 bg-red-50/60 dark:border-red-500/40 dark:bg-red-500/5"
          : "border-amber-300 bg-amber-50/60 dark:border-amber-400/40 dark:bg-amber-400/5"
      )}
    >
      <CardContent className="py-2.5">
        <button
          className="w-full flex items-center gap-2 text-left"
          onClick={() => setExpanded((v) => !v)}
        >
          <div className="flex items-center gap-2 flex-1">
            {errors.length > 0 && (
              <Badge variant="destructive">{errors.length} error{errors.length !== 1 ? "s" : ""}</Badge>
            )}
            {warns.length > 0 && (
              <Badge variant="warning">{warns.length} warning{warns.length !== 1 ? "s" : ""}</Badge>
            )}
          </div>
          <span className="text-xs text-ink-400 flex items-center gap-0.5">
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            {expanded ? "Collapse" : "Expand"}
          </span>
        </button>
        {expanded && (
          <ul className="mt-2.5 space-y-1.5 text-sm">
            {filtered.map((issue, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  className={cn(
                    "mt-1.5 w-1.5 h-1.5 rounded-full flex-none",
                    issue.level === "error" ? "bg-red-500" : "bg-amber-500"
                  )}
                />
                <span className="flex-1 text-ink-700 dark:text-ink-300">{issue.message}</span>
                {issue.scope === "rule" && issue.index !== undefined && onJumpToRule && (
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs"
                    onClick={() => onJumpToRule(issue.index!)}
                  >
                    Jump to
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
