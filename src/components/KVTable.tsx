import { KeyValue } from "../types";
import { Card, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface Props {
  rows: KeyValue[];
  onChange: (rows: KeyValue[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}

export function KVTable({ rows, onChange, keyPlaceholder = "key", valuePlaceholder = "value" }: Props) {
  const update = (i: number, patch: Partial<KeyValue>) => {
    const next = rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r));
    onChange(next);
  };
  const remove = (i: number) => onChange(rows.filter((_, idx) => idx !== i));
  const add = () => onChange([...rows, { key: "", value: "" }]);

  return (
    <Card className="overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-ink-500 text-xs uppercase tracking-wider">
            <th className="text-left font-medium px-3 py-2 w-[28%]">Key</th>
            <th className="text-left font-medium px-3 py-2">Value</th>
            <th className="w-10"></th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={3} className="text-center py-8 text-ink-400">
                No entries — click + Add below
              </td>
            </tr>
          )}
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-ink-100 dark:border-ink-800/60 transition-colors hover:bg-ink-100/50 dark:hover:bg-ink-800/30">
              <td className="px-3 py-1.5 min-w-0">
                <Input
                  mono
                  className="border-transparent hover:border-ink-200 dark:hover:border-ink-700"
                  value={r.key}
                  placeholder={keyPlaceholder}
                  onChange={(e) => update(i, { key: e.target.value })}
                />
              </td>
              <td className="px-3 py-1.5 min-w-0">
                <Input
                  mono
                  className="border-transparent hover:border-ink-200 dark:hover:border-ink-700"
                  value={r.value}
                  placeholder={valuePlaceholder}
                  onChange={(e) => update(i, { value: e.target.value })}
                />
              </td>
              <td className="px-2 w-10 flex-none">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-ink-400 hover:text-destructive hover:bg-destructive/10 w-7 h-7"
                  onClick={() => remove(i)}
                  title="Remove"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <CardFooter>
        <Button variant="ghost" size="sm" className="text-ink-500" onClick={add}>
          + Add field
        </Button>
      </CardFooter>
    </Card>
  );
}
