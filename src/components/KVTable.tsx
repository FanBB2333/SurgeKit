import { KeyValue } from "../types";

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
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-ink-500 text-xs uppercase tracking-wider">
            <th className="text-left font-medium px-3 py-2 w-[28%]">Key</th>
            <th className="text-left font-medium px-3 py-2">Value</th>
            <th className="w-8"></th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={3} className="text-center py-8 text-ink-400">
                暂无字段，点击下方 + 添加
              </td>
            </tr>
          )}
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-ink-100 dark:border-ink-800/60">
              <td className="px-3 py-1.5">
                <input
                  className="input input-mono border-transparent hover:border-ink-200 dark:hover:border-ink-700"
                  value={r.key}
                  placeholder={keyPlaceholder}
                  onChange={(e) => update(i, { key: e.target.value })}
                />
              </td>
              <td className="px-3 py-1.5">
                <input
                  className="input input-mono border-transparent hover:border-ink-200 dark:hover:border-ink-700"
                  value={r.value}
                  placeholder={valuePlaceholder}
                  onChange={(e) => update(i, { value: e.target.value })}
                />
              </td>
              <td className="px-2">
                <button
                  className="btn-ghost w-7 h-7 rounded-md text-ink-400 hover:text-red-500 inline-flex items-center justify-center"
                  onClick={() => remove(i)}
                  title="删除"
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-ink-100 dark:border-ink-800/60 px-3 py-2">
        <button className="btn btn-ghost text-ink-500" onClick={add}>
          + 添加字段
        </button>
      </div>
    </div>
  );
}
