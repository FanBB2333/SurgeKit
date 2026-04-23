interface Item {
  name: string;
  raw: string;
}

interface Props {
  items: Item[];
  onChange: (items: Item[]) => void;
  label: string;
  rawPlaceholder?: string;
}

export function NamedList({ items, onChange, label, rawPlaceholder }: Props) {
  const update = (i: number, patch: Partial<Item>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const add = () => onChange([...items, { name: "", raw: "" }]);

  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <div className="card py-10 text-center text-ink-400 text-sm">
          暂无 {label}
        </div>
      )}
      {items.map((it, i) => (
        <div key={i} className="card p-3 flex gap-2 items-start">
          <input
            className="input input-mono w-[200px] flex-none"
            value={it.name}
            onChange={(e) => update(i, { name: e.target.value })}
            placeholder="名称"
          />
          <span className="text-ink-400 pt-1.5">=</span>
          <input
            className="input input-mono flex-1"
            value={it.raw}
            onChange={(e) => update(i, { raw: e.target.value })}
            placeholder={rawPlaceholder}
          />
          <button
            className="btn-ghost w-7 h-8 rounded-md text-ink-400 hover:text-red-500 inline-flex items-center justify-center flex-none"
            onClick={() => remove(i)}
            title="删除"
          >
            ×
          </button>
        </div>
      ))}
      <button className="btn btn-ghost text-ink-500" onClick={add}>
        + 添加 {label}
      </button>
    </div>
  );
}
