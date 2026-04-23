import { useEffect, useMemo, useRef, useState } from "react";
import type { MatchResult, RuleItem } from "../types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Check, X, SkipForward, CornerDownRight, Target, ArrowDown } from "lucide-react";

interface Props {
  rules: RuleItem[];
  result: MatchResult | null;
  ruleSets?: Record<string, RuleItem[]>;
  onJumpTo?: (index: number) => void;
}

type NodeStatus = "pending" | "checking" | "skipped" | "matched" | "later";

interface RuleNode {
  rule: RuleItem;
  index: number;
  status: NodeStatus;
  // If matched via a RULE-SET, expose the matched sub rule & index.
  subMatch?: { subIndex: number; sub: RuleItem };
}

function deriveReasonForSubMatch(result: MatchResult): number | null {
  if (!result.matched || !result.reason) return null;
  // Reason from backend looks like: "host equals X (RULE-SET ref #SUB_IDX)"
  const m = result.reason.match(/\(RULE-SET [^#]*#(\d+)\)/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return Number.isFinite(n) && n > 0 ? n - 1 : null;
}

export function RuleTestFlow({ rules, result, ruleSets, onJumpTo }: Props) {
  const [cursor, setCursor] = useState<number>(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Target index: either the matched index, or all rules (for "no match").
  const targetIndex = useMemo(() => {
    if (!result) return -1;
    if (result.matched && typeof result.index === "number") return result.index;
    return rules.length - 1;
  }, [result, rules.length]);

  // Animate the cursor from -1 to targetIndex with a small stagger.
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!result) {
      setCursor(-1);
      return;
    }
    setCursor(-1);
    const stepMs = Math.max(40, Math.min(90, 900 / Math.max(1, targetIndex + 1)));
    let i = -1;
    const tick = () => {
      i += 1;
      setCursor(i);
      if (i < targetIndex) {
        timer.current = setTimeout(tick, stepMs);
      }
    };
    timer.current = setTimeout(tick, 120);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [result, targetIndex]);

  const subMatchIdx = useMemo(
    () => (result ? deriveReasonForSubMatch(result) : null),
    [result]
  );

  const nodes: RuleNode[] = useMemo(() => {
    return rules.map((r, i) => {
      let status: NodeStatus = "later";
      if (!result) {
        status = "later";
      } else if (result.matched && result.index === i) {
        status = i <= cursor ? "matched" : "checking";
      } else if (typeof result.index === "number" && i < result.index) {
        status = i <= cursor ? "skipped" : "checking";
      } else if (!result.matched) {
        status = i <= cursor ? "skipped" : "checking";
      } else {
        status = "later";
      }
      let subMatch: RuleNode["subMatch"] | undefined;
      if (
        result?.matched &&
        result.index === i &&
        r.type === "RULE-SET" &&
        subMatchIdx !== null &&
        ruleSets
      ) {
        const set = ruleSets[r.value];
        if (set && set[subMatchIdx]) {
          subMatch = { subIndex: subMatchIdx, sub: set[subMatchIdx] };
        }
      }
      return { rule: r, index: i, status, subMatch };
    });
  }, [rules, result, cursor, ruleSets, subMatchIdx]);

  if (rules.length === 0) {
    return (
      <div className="text-sm text-ink-400 text-center py-8">
        No rules to evaluate
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-ink-500">
        <Target className="h-3.5 w-3.5" />
        <span>Evaluation flow — rules run top-down until one matches</span>
      </div>
      <div className="relative">
        <ol className="space-y-1.5">
          {nodes.map((n, i) => (
            <li key={n.index} className="relative">
              <FlowNode
                node={n}
                last={i === nodes.length - 1}
                visited={cursor >= n.index}
                onJump={() => onJumpTo?.(n.index)}
              />
            </li>
          ))}
          {/* Terminal marker */}
          {result && !result.matched && cursor >= rules.length - 1 && (
            <li>
              <div className="flex items-center gap-2 pl-1">
                <Badge variant="warning" className="text-[10px]">NO MATCH</Badge>
                <span className="text-xs text-ink-500">{result.reason}</span>
              </div>
            </li>
          )}
        </ol>
      </div>
    </div>
  );
}

function FlowNode({
  node,
  last,
  visited,
  onJump,
}: {
  node: RuleNode;
  last: boolean;
  visited: boolean;
  onJump?: () => void;
}) {
  const { rule, index, status, subMatch } = node;

  const statusStyle = {
    matched: "border-accent/60 bg-accent/10 dark:bg-accent/15 shadow-card",
    skipped: "border-ink-200/70 dark:border-ink-800/70 bg-ink-50/60 dark:bg-ink-900/40 opacity-75",
    later: "border-dashed border-ink-200 dark:border-ink-800 bg-transparent opacity-40",
    checking: "border-ink-200 dark:border-ink-800 bg-ink-50/40 dark:bg-ink-900/30 opacity-50",
    pending: "border-ink-200 dark:border-ink-800 bg-ink-50/40 dark:bg-ink-900/30 opacity-60",
  }[status];

  const Icon =
    status === "matched" ? Check : status === "skipped" ? X : SkipForward;
  const iconColor =
    status === "matched"
      ? "text-accent"
      : status === "skipped"
      ? "text-ink-400"
      : "text-ink-300";

  return (
    <div>
      <Card
        className={cn(
          "group flex items-center gap-2 px-2.5 py-1.5 border transition-all duration-300",
          statusStyle,
          visited && status === "matched" && "ring-2 ring-accent/40",
          onJump && "cursor-pointer hover:border-accent/50"
        )}
        onClick={onJump}
        style={{
          transform: visited ? "translateX(0)" : "translateX(-4px)",
          opacity: visited || status === "later" ? undefined : 0.35,
        }}
      >
        <div
          className={cn(
            "flex-none w-6 h-6 rounded-full border flex items-center justify-center",
            status === "matched"
              ? "border-accent/60 bg-accent/15"
              : "border-ink-200 dark:border-ink-800"
          )}
        >
          <Icon className={cn("h-3 w-3", iconColor)} />
        </div>
        <div className="font-mono text-[11px] text-ink-400 flex-none w-7 text-right">
          #{index + 1}
        </div>
        <div className="flex-1 min-w-0 font-mono text-[12.5px] truncate">
          <span
            className={cn(
              "font-semibold",
              status === "matched" ? "text-accent" : "text-ink-700 dark:text-ink-200"
            )}
          >
            {rule.type}
          </span>
          {rule.type !== "FINAL" && rule.value && (
            <>
              <span className="text-ink-400">, </span>
              <span className="text-ink-700 dark:text-ink-200">{rule.value}</span>
            </>
          )}
          <span className="text-ink-400">, </span>
          <span className="font-semibold text-ink-800 dark:text-ink-100">{rule.policy}</span>
          {rule.options.length > 0 && (
            <>
              <span className="text-ink-400">, </span>
              <span className="text-ink-500">{rule.options.join(",")}</span>
            </>
          )}
        </div>
        {status === "matched" && (
          <Badge variant="accent" className="text-[10px]">MATCH</Badge>
        )}
        {status === "skipped" && (
          <span className="text-[10px] text-ink-400">no match</span>
        )}
        {status === "later" && (
          <span className="text-[10px] text-ink-300">skipped</span>
        )}
      </Card>

      {/* Sub-match branch for RULE-SET */}
      {subMatch && (
        <div className="ml-8 mt-1 flex items-start gap-2 animate-in fade-in-0 slide-in-from-left-2 duration-300">
          <CornerDownRight className="h-3.5 w-3.5 text-accent mt-1.5 flex-none" />
          <Card className="flex-1 border-accent/30 bg-accent/5 px-2.5 py-1.5 flex items-center gap-2">
            <Badge variant="accent" className="text-[10px]">SET #{subMatch.subIndex + 1}</Badge>
            <div className="font-mono text-[12px] truncate">
              <span className="text-accent font-semibold">{subMatch.sub.type}</span>
              {subMatch.sub.value && (
                <>
                  <span className="text-ink-400">, </span>
                  <span>{subMatch.sub.value}</span>
                </>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Vertical connector */}
      {!last && (
        <div
          className={cn(
            "flex justify-center py-0.5 transition-opacity duration-300",
            visited ? "opacity-60" : "opacity-20"
          )}
          aria-hidden
        >
          <ArrowDown
            className={cn(
              "h-3 w-3",
              status === "matched" ? "text-accent" : "text-ink-400"
            )}
          />
        </div>
      )}
    </div>
  );
}
