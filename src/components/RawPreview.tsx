import { useEffect, useState } from "react";
import { serializeConf } from "../api";
import { SurgeConfig } from "../types";

export function RawPreview({ config }: { config: SurgeConfig }) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    serializeConf(config).then((t) => {
      if (!cancelled) setText(t);
    });
    return () => {
      cancelled = true;
    };
  }, [config]);

  return (
    <div className="card h-full flex flex-col overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-ink-100 dark:border-ink-800/60">
        <div className="section-title">预览</div>
        <div className="flex-1" />
        <button
          className="btn btn-ghost text-xs"
          onClick={() => {
            navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "已复制" : "复制"}
        </button>
      </div>
      <pre className="flex-1 overflow-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed text-ink-800 dark:text-ink-200 whitespace-pre">
        {text}
      </pre>
    </div>
  );
}
