import { useEffect, useMemo, useState } from "react";
import { open as openDialog, save as saveDialog } from "@tauri-apps/plugin-dialog";
import { parseConf, readConf, serializeConf, writeConf } from "./api";
import { emptyConfig, SurgeConfig } from "./types";
import { SAMPLE_CONF } from "./sample";
import { KVTable } from "./components/KVTable";
import { NamedList } from "./components/NamedList";
import { RulesEditor } from "./components/RulesEditor";
import { RuleTester } from "./components/RuleTester";
import { RawPreview } from "./components/RawPreview";

type TabId =
  | "general"
  | "proxy"
  | "group"
  | "rule"
  | "tester"
  | "replica"
  | "other";

const TABS: { id: TabId; label: string; hint?: (cfg: SurgeConfig) => string | number }[] = [
  { id: "general", label: "General", hint: (c) => c.general.length },
  { id: "proxy", label: "Proxy", hint: (c) => c.proxy.length },
  { id: "group", label: "Proxy Group", hint: (c) => c.proxy_group.length },
  { id: "rule", label: "Rule", hint: (c) => c.rule.length },
  { id: "tester", label: "规则测试" },
  { id: "replica", label: "Replica", hint: (c) => c.replica.length },
  { id: "other", label: "其它", hint: (c) => c.other_sections.length },
];

export default function App() {
  const [config, setConfig] = useState<SurgeConfig>(emptyConfig);
  const [path, setPath] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<TabId>("general");
  const [showPreview, setShowPreview] = useState(true);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    parseConf(SAMPLE_CONF).then(setConfig);
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const mutate = (next: SurgeConfig) => {
    setConfig(next);
    setDirty(true);
  };

  const policies = useMemo(() => {
    const set = new Set<string>(["DIRECT", "REJECT"]);
    config.proxy.forEach((p) => set.add(p.name));
    config.proxy_group.forEach((g) => set.add(g.name));
    return Array.from(set);
  }, [config.proxy, config.proxy_group]);

  const onOpen = async () => {
    const selected = await openDialog({
      multiple: false,
      filters: [{ name: "Surge Config", extensions: ["conf", "txt"] }],
    });
    if (typeof selected !== "string") return;
    const text = await readConf(selected);
    const cfg = await parseConf(text);
    setConfig(cfg);
    setPath(selected);
    setDirty(false);
    flash("已打开配置");
  };

  const onSave = async (saveAs = false) => {
    let target = path;
    if (!target || saveAs) {
      const picked = await saveDialog({
        defaultPath: path ?? "SurgeKit.conf",
        filters: [{ name: "Surge Config", extensions: ["conf"] }],
      });
      if (typeof picked !== "string") return;
      target = picked;
    }
    const text = await serializeConf(config);
    await writeConf(target, text);
    setPath(target);
    setDirty(false);
    flash("已保存");
  };

  const onLoadSample = async () => {
    const cfg = await parseConf(SAMPLE_CONF);
    setConfig(cfg);
    setPath(null);
    setDirty(false);
    flash("已载入示例");
  };

  const fileBaseName = path ? path.split("/").pop() : "未命名配置";

  return (
    <div className="h-full flex flex-col text-ink-900 dark:text-ink-100">
      {/* Top bar */}
      <header className="h-12 flex items-center gap-2 px-4 border-b border-ink-200 dark:border-ink-800 bg-white/80 dark:bg-ink-900/60 backdrop-blur">
        <div className="flex items-center gap-2 select-none">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center text-white text-xs font-bold">
            S
          </div>
          <div className="font-semibold tracking-tight">SurgeKit</div>
        </div>
        <div className="w-px h-5 bg-ink-200 dark:bg-ink-800 mx-2" />
        <div className="text-sm text-ink-500 truncate max-w-[360px]">
          {fileBaseName}
          {dirty && <span className="text-accent"> •</span>}
        </div>
        <div className="flex-1" />
        <button className="btn" onClick={onLoadSample} title="载入示例">
          示例
        </button>
        <button className="btn" onClick={onOpen}>打开</button>
        <button className="btn" onClick={() => onSave(false)}>保存</button>
        <button className="btn btn-primary" onClick={() => onSave(true)}>另存为</button>
        <button
          className="btn btn-ghost text-ink-500"
          onClick={() => setShowPreview((v) => !v)}
          title="切换预览面板"
        >
          {showPreview ? "隐藏预览" : "显示预览"}
        </button>
      </header>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar */}
        <nav className="w-48 flex-none border-r border-ink-200 dark:border-ink-800 py-3 px-2 bg-ink-50/60 dark:bg-ink-950/40">
          <ul className="space-y-0.5">
            {TABS.map((t) => {
              const count = t.hint?.(config);
              const active = tab === t.id;
              return (
                <li key={t.id}>
                  <button
                    className={[
                      "w-full flex items-center gap-2 px-2.5 h-8 rounded-md text-sm transition",
                      active
                        ? "bg-accent text-white shadow-card"
                        : "text-ink-700 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-800/60",
                    ].join(" ")}
                    onClick={() => {
                      setTab(t.id);
                      setHighlight(null);
                    }}
                  >
                    <span className="flex-1 text-left">{t.label}</span>
                    {count !== undefined && count !== "" && (
                      <span
                        className={[
                          "text-[11px] font-mono",
                          active ? "text-white/80" : "text-ink-400",
                        ].join(" ")}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Main */}
        <main className="flex-1 min-w-0 flex">
          <section className="flex-1 min-w-0 overflow-auto p-5 space-y-3">
            {tab === "general" && (
              <>
                <h2 className="text-base font-semibold">[General]</h2>
                <p className="text-sm text-ink-500">通用配置，如 DNS / 日志级别 / 代理绕过等</p>
                <KVTable
                  rows={config.general}
                  onChange={(general) => mutate({ ...config, general })}
                  keyPlaceholder="loglevel"
                  valuePlaceholder="notify"
                />
              </>
            )}
            {tab === "replica" && (
              <>
                <h2 className="text-base font-semibold">[Replica]</h2>
                <KVTable
                  rows={config.replica}
                  onChange={(replica) => mutate({ ...config, replica })}
                />
              </>
            )}
            {tab === "proxy" && (
              <>
                <h2 className="text-base font-semibold">[Proxy]</h2>
                <p className="text-sm text-ink-500">代理节点。右侧保存节点定义原文（ss, vmess, trojan 等）</p>
                <NamedList
                  label="节点"
                  items={config.proxy}
                  onChange={(proxy) => mutate({ ...config, proxy })}
                  rawPlaceholder="ss, example.com, 443, encrypt-method=aes-256-gcm, password=xxx"
                />
              </>
            )}
            {tab === "group" && (
              <>
                <h2 className="text-base font-semibold">[Proxy Group]</h2>
                <p className="text-sm text-ink-500">策略组：select / url-test / fallback / load-balance</p>
                <NamedList
                  label="策略组"
                  items={config.proxy_group}
                  onChange={(proxy_group) => mutate({ ...config, proxy_group })}
                  rawPlaceholder="select, HK-Node, US-Node, DIRECT"
                />
              </>
            )}
            {tab === "rule" && (
              <>
                <h2 className="text-base font-semibold">[Rule]</h2>
                <p className="text-sm text-ink-500">规则按顺序匹配，FINAL 作为兜底</p>
                <RulesEditor
                  rules={config.rule}
                  policies={policies}
                  onChange={(rule) => mutate({ ...config, rule })}
                  highlightIndex={highlight}
                />
              </>
            )}
            {tab === "tester" && (
              <>
                <h2 className="text-base font-semibold">规则测试</h2>
                <p className="text-sm text-ink-500">
                  对当前规则列表按顺序匹配，定位到第一条命中项。IP-CIDR 需要输入纯 IP；GEOIP 使用 <span className="chip">geoip:CN</span> 形式测试
                </p>
                <RuleTester
                  rules={config.rule}
                  onJumpTo={(i) => {
                    setTab("rule");
                    setHighlight(i);
                  }}
                />
              </>
            )}
            {tab === "other" && (
              <>
                <h2 className="text-base font-semibold">其它 Section</h2>
                <p className="text-sm text-ink-500">未解析的 section 将原样保留</p>
                {config.other_sections.length === 0 && (
                  <div className="card py-10 text-center text-ink-400 text-sm">无</div>
                )}
                {config.other_sections.map(([name, body], i) => (
                  <div key={i} className="card">
                    <div className="flex items-center px-3 py-2 border-b border-ink-100 dark:border-ink-800/60">
                      <div className="font-mono text-sm">[{name}]</div>
                    </div>
                    <pre className="px-3 py-2 font-mono text-[12.5px] whitespace-pre overflow-auto max-h-[280px]">
                      {body}
                    </pre>
                  </div>
                ))}
              </>
            )}
          </section>

          {showPreview && (
            <aside className="w-[420px] flex-none border-l border-ink-200 dark:border-ink-800 p-3 bg-ink-50/60 dark:bg-ink-950/40">
              <RawPreview config={config} />
            </aside>
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-ink-900 text-white text-sm px-3 py-1.5 rounded-md shadow-pop">
          {toast}
        </div>
      )}
    </div>
  );
}
