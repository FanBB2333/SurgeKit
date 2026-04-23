import { useEffect, useState } from "react";
import { serializeConf } from "../api";
import { SurgeConfig } from "../types";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Copy, Check } from "lucide-react";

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
    <Card className="h-full flex flex-col overflow-hidden">
      <CardHeader>
        <CardTitle>Preview</CardTitle>
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </CardHeader>
      <ScrollArea className="flex-1">
        <pre className="px-4 py-3 font-mono text-[12.5px] leading-relaxed text-ink-800 dark:text-ink-200 whitespace-pre">
          {text}
        </pre>
      </ScrollArea>
    </Card>
  );
}
