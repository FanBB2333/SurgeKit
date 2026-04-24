import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { open as openDialog, save as saveDialog } from "@tauri-apps/plugin-dialog";
import { Group as PanelGroup, Panel, Separator as PanelResizeHandle } from "react-resizable-panels";
import { parseConf, readConf, serializeConf, writeConf } from "./api";
import { emptyConfig, SurgeConfig } from "./types";
import { SAMPLE_CONF } from "./sample";
import { useHistory } from "./useHistory";
import { basename, dropRecent, loadRecent, pushRecent } from "./recent";
import { KVTable } from "./components/KVTable";
import { ProxyEditor } from "./components/ProxyEditor";
import { ProxyGroupEditor } from "./components/ProxyGroupEditor";
import { RulesEditor } from "./components/RulesEditor";
import { RuleTester } from "./components/RuleTester";
import { MonacoPreview } from "./components/MonacoPreview";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { RecentMenu } from "./components/RecentMenu";
import { IssuesBanner } from "./components/IssuesBanner";
import { ThemeSwitch } from "./components/ThemeSwitch";
import { RuleSetsPanel, type RuleSetBinding } from "./components/RuleSetsPanel";
import { ConfigMenu } from "./components/ConfigMenu";
import { OpenInIdeMenu } from "./components/OpenInIdeMenu";
import { SettingsDialog } from "./components/SettingsDialog";
import { validate } from "./validate";
import { useTheme } from "./theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { Undo2, Redo2, Eye, Zap, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";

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
  { id: "tester", label: "Rule Tester" },
  { id: "replica", label: "Replica", hint: (c) => c.replica.length },
  { id: "other", label: "Other", hint: (c) => c.other_sections.length },
];

// Detect macOS for traffic-light padding in immersive titlebar
const IS_MAC = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);

export default function App() {
  const history = useHistory<SurgeConfig>(emptyConfig());
  const config = history.state;

  const [path, setPath] = useState<string | null>(null);
  const [savedHash, setSavedHash] = useState<string>("");
  const [tab, setTab] = useState<TabId>("general");
  const [showPreview, setShowPreview] = useState(true);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [pending, setPending] = useState<null | { title: string; message: string; run: () => void }>(
    null
  );
  const [ruleSets, setRuleSets] = useState<RuleSetBinding[]>([]);
  const [autoSave, setAutoSave] = useState<boolean>(
    () => localStorage.getItem("surgekit.autoSave") === "true"
  );
  const [surgeDir, setSurgeDir] = useState<string | null>(
    () => localStorage.getItem("surgekit.surgeDir")
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [externalChange, setExternalChange] = useState(false);
  const isSavingRef = useRef(false);
  const lastKnownTextRef = useRef("");
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const theme = useTheme();
  const isDark = useMemo(() => {
    if (theme.mode === "dark") return true;
    if (theme.mode === "light") return false;
    return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }, [theme.mode]);

  useEffect(() => {
    setRecent(loadRecent());
    parseConf(SAMPLE_CONF).then((cfg) => {
      history.reset(cfg);
      setSavedHash(JSON.stringify(cfg));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = useMemo(
    () => JSON.stringify(config) !== savedHash,
    [config, savedHash]
  );

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const mutate = useCallback(
    (next: SurgeConfig) => history.set(next),
    [history]
  );

  const issues = useMemo(() => validate(config), [config]);
  const errorCount = issues.filter((i) => i.level === "error").length;
  const warnCount = issues.filter((i) => i.level === "warn").length;

  const jumpToRule = (i: number) => {
    setTab("rule");
    setHighlight(i);
  };

  const policies = useMemo(() => {
    const set = new Set<string>(["DIRECT", "REJECT", "REJECT-TINYGIF", "REJECT-DROP"]);
    config.proxy.forEach((p) => set.add(p.name));
    config.proxy_group.forEach((g) => set.add(g.name));
    return Array.from(set);
  }, [config.proxy, config.proxy_group]);

  const referencedRuleSets = useMemo(() => {
    const set = new Set<string>();
    config.rule.forEach((r) => {
      if (r.type === "RULE-SET" && r.value.trim()) set.add(r.value.trim());
    });
    return Array.from(set);
  }, [config.rule]);

  const ruleSetMap = useMemo(() => {
    const out: Record<string, import("./types").RuleItem[]> = {};
    for (const b of ruleSets) {
      if (!b.error) out[b.ref] = b.rules;
    }
    return out;
  }, [ruleSets]);

  const confirmIfDirty = (title: string, message: string, run: () => void) => {
    if (dirty) {
      setPending({ title, message, run });
    } else {
      run();
    }
  };

  const doOpenPath = async (selected: string) => {
    try {
      const text = await readConf(selected);
      const cfg = await parseConf(text);
      history.reset(cfg);
      setPath(selected);
      lastKnownTextRef.current = text;
      setSavedHash(JSON.stringify(cfg));
      setRecent(pushRecent(selected));
      setExternalChange(false);
      flash(`Opened ${basename(selected)}`);
    } catch (e) {
      flash(`Failed to open: ${e}`);
    }
  };

  const onOpen = async () => {
    confirmIfDirty("Discard unsaved changes?", "The current config has unsaved changes.", async () => {
      const selected = await openDialog({
        multiple: false,
        filters: [{ name: "Surge Config", extensions: ["conf", "txt"] }],
      });
      if (typeof selected !== "string") return;
      await doOpenPath(selected);
    });
  };

  const onPickRecent = (p: string) => {
    confirmIfDirty("Discard unsaved changes?", "The current config has unsaved changes.", () => doOpenPath(p));
  };

  const onRemoveRecent = (p: string) => setRecent(dropRecent(p));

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
    try {
      isSavingRef.current = true;
      const text = await serializeConf(config);
      await writeConf(target, text);
      lastKnownTextRef.current = text;
      setPath(target);
      setSavedHash(JSON.stringify(config));
      setRecent(pushRecent(target));
      setTimeout(() => { isSavingRef.current = false; }, 500);
      flash("Saved");
    } catch (e) {
      isSavingRef.current = false;
      flash(`Failed to save: ${e}`);
    }
  };

  const onLoadSample = () => {
    confirmIfDirty("Load sample config?", "The current config has unsaved changes.", async () => {
      const cfg = await parseConf(SAMPLE_CONF);
      history.reset(cfg);
      setPath(null);
      lastKnownTextRef.current = "";
      setSavedHash(JSON.stringify(cfg));
      flash("Sample config loaded");
    });
  };

  const onNewEmpty = () => {
    confirmIfDirty("Start a new empty config?", "The current config has unsaved changes.", () => {
      const cfg = emptyConfig();
      history.reset(cfg);
      setPath(null);
      lastKnownTextRef.current = "";
      setSavedHash(JSON.stringify(cfg));
      flash("New config");
    });
  };

  // Auto-save: debounce 1.5s after config changes when dirty and a file is open
  useEffect(() => {
    if (!autoSave || !path || !dirty) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        isSavingRef.current = true;
        const text = await serializeConf(config);
        await writeConf(path, text);
        lastKnownTextRef.current = text;
        setSavedHash(JSON.stringify(config));
        setTimeout(() => { isSavingRef.current = false; }, 500);
        flash("⚡ Auto-saved");
      } catch (e) {
        isSavingRef.current = false;
        flash(`Auto-save failed: ${e}`);
      }
    }, 1500);
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, autoSave, path, dirty]);

  // File polling: detect external changes every 3s
  useEffect(() => {
    if (!path) return;
    const poll = async () => {
      if (isSavingRef.current) return;
      try {
        const text = await readConf(path);
        if (lastKnownTextRef.current !== "" && text !== lastKnownTextRef.current) {
          setExternalChange(true);
          lastKnownTextRef.current = text;
        }
      } catch {
        // file deleted or unreadable, silently ignore
      }
    };
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, [path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (!meta) return;
      if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        void onSave(e.shiftKey);
      } else if (e.key === "o" || e.key === "O") {
        e.preventDefault();
        void onOpen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, dirty, config, savedHash]);

  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBefore);
    return () => window.removeEventListener("beforeunload", onBefore);
  }, [dirty]);

  const fileBaseName = path ? basename(path) : "Untitled Config";

  return (
    <TooltipProvider delayDuration={600}>
    <div className="h-full flex flex-col text-ink-800 dark:text-ink-100 bg-ink-50 dark:bg-ink-950">
      {/* Immersive draggable titlebar */}
      <header
        data-tauri-drag-region
        className={cn(
          "h-11 flex items-center gap-1 px-3 border-b border-ink-200 dark:border-ink-800",
          "bg-ink-50/85 dark:bg-ink-950/70 backdrop-blur",
          IS_MAC && "pl-20" // leave room for traffic lights
        )}
      >
        <div data-tauri-drag-region className="flex items-center gap-2 select-none">
          <div data-tauri-drag-region className="w-6 h-6 rounded-md bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center text-white text-xs font-bold shadow-card">
            S
          </div>
          <div data-tauri-drag-region className="font-semibold tracking-tight text-ink-800 dark:text-ink-100">SurgeKit</div>
        </div>
        <Separator data-tauri-drag-region orientation="vertical" className="h-5 mx-2" />
        <ConfigMenu
          fileBaseName={fileBaseName}
          dirty={dirty}
          recent={recent}
          customDir={surgeDir}
          hasPath={!!path}
          onPick={onPickRecent}
          onRemoveRecent={onRemoveRecent}
          onNewEmpty={onNewEmpty}
          onNewFromSample={onLoadSample}
          onOpen={onOpen}
          onReload={() => path && doOpenPath(path)}
        />

        {/* spacer (drag region) */}
        <div data-tauri-drag-region className="flex-1 self-stretch" />

        {/* All toolbar buttons normalized to h-8 */}
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-ink-500" onClick={history.undo} disabled={!history.canUndo}>
                <Undo2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Undo (⌘Z)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-ink-500" onClick={history.redo} disabled={!history.canRedo}>
                <Redo2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Redo (⌘⇧Z)</TooltipContent>
          </Tooltip>
        </div>

        {(errorCount > 0 || warnCount > 0) && (
          <div className="flex items-center">
            <Separator data-tauri-drag-region orientation="vertical" className="h-5 mx-1" />
            <Button
              variant="ghost"
              size="default"
              className="h-8 gap-1.5 text-xs px-2"
              onClick={() => {
                const first = issues.find((i) => i.scope === "rule" && i.index !== undefined);
                if (first) jumpToRule(first.index!);
              }}
              title="View config issues"
            >
              {errorCount > 0 && (
                <span className="inline-flex items-center gap-1 text-red-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                  {errorCount}
                </span>
              )}
              {warnCount > 0 && (
                <span className="inline-flex items-center gap-1 text-amber-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  {warnCount}
                </span>
              )}
            </Button>
          </div>
        )}

        <Separator data-tauri-drag-region orientation="vertical" className="h-5 mx-1" />

        {/* File actions — all h-8 */}
        <div className="flex items-center gap-1">
          <Button variant="outline" size="default" className="h-8 px-2.5 text-xs" onClick={onLoadSample}>Sample</Button>
          <div className="flex items-stretch">
            <Button variant="outline" size="default" className="h-8 px-2.5 text-xs rounded-r-none border-r-0" onClick={onOpen}>Open</Button>
            <RecentMenu recent={recent} onPick={onPickRecent} onRemove={onRemoveRecent} />
          </div>
          <Button variant="outline" size="default" className="h-8 px-2.5 text-xs" onClick={() => onSave(false)}>Save</Button>
          <Button variant="primary" size="default" className="h-8 px-2.5 text-xs" onClick={() => onSave(true)}>Save As</Button>
          <OpenInIdeMenu path={path} onFlash={flash} />
        </div>

        <Separator data-tauri-drag-region orientation="vertical" className="h-5 mx-1" />

        {/* View / auto-save */}
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn("h-8 w-8", autoSave ? "text-accent" : "text-ink-500")}
                onClick={() => {
                  const next = !autoSave;
                  setAutoSave(next);
                  localStorage.setItem("surgekit.autoSave", next ? "true" : "false");
                }}
              >
                <Zap className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{autoSave ? "Auto-save enabled (click to disable)" : "Click to enable auto-save"}</TooltipContent>
          </Tooltip>
          {!showPreview && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-ink-500" onClick={() => setShowPreview(true)}>
                  <Eye className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Show preview</TooltipContent>
            </Tooltip>
          )}
          <ThemeSwitch mode={theme.mode} onChange={theme.setMode} />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-ink-500"
                onClick={() => setSettingsOpen(true)}
              >
                <SettingsIcon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Settings</TooltipContent>
          </Tooltip>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar */}
        <nav className="w-40 flex-none border-r border-ink-200 dark:border-ink-800 py-3 px-2 bg-ink-100/40 dark:bg-ink-950/50">
          <ul className="space-y-0.5">
            {TABS.map((t) => {
              const count = t.hint?.(config);
              const active = tab === t.id;
              return (
                <li key={t.id}>
                  <button
                    className={cn(
                      "w-full flex items-center gap-2 px-2.5 h-8 rounded-md text-sm transition-colors",
                      active
                        ? "bg-accent text-white shadow-card"
                        : "text-ink-700 dark:text-ink-300 hover:bg-ink-200/60 dark:hover:bg-ink-800/60",
                    )}
                    onClick={() => {
                      setTab(t.id);
                      if (t.id !== "rule") setHighlight(null);
                    }}
                  >
                    <span className="flex-1 text-left">{t.label}</span>
                    {count !== undefined && count !== "" && (
                      <span className={cn("text-[11px] font-mono", active ? "text-white/80" : "text-ink-400")}>
                        {count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Main area: resizable split between editor pane and preview */}
        <main className="flex-1 min-w-0">
          {showPreview ? (
            <PanelGroup orientation="horizontal">
              <Panel defaultSize={62} minSize={40} className="min-w-0">
                <EditorPane
                  tab={tab}
                  config={config}
                  mutate={mutate}
                  issues={issues}
                  jumpToRule={jumpToRule}
                  policies={policies}
                  highlight={highlight}
                  ruleSets={ruleSets}
                  setRuleSets={setRuleSets}
                  ruleSetMap={ruleSetMap}
                  referencedRuleSets={referencedRuleSets}
                />
              </Panel>
              <PanelResizeHandle className="w-1.5 bg-ink-200/60 dark:bg-ink-800/60 hover:bg-accent/40 transition-colors cursor-col-resize" />
              <Panel defaultSize={38} minSize={24} className="min-w-0">
                <div className="preview-enter h-full p-3 bg-ink-100/30 dark:bg-ink-950/40">
                  <MonacoPreview
                    config={config}
                    onChange={mutate}
                    isDark={isDark}
                    onHide={() => setShowPreview(false)}
                  />
                </div>
              </Panel>
            </PanelGroup>
          ) : (
            <div className="preview-enter h-full">
              <EditorPane
                tab={tab}
                config={config}
                mutate={mutate}
                issues={issues}
                jumpToRule={jumpToRule}
                policies={policies}
                highlight={highlight}
                ruleSets={ruleSets}
                setRuleSets={setRuleSets}
                ruleSetMap={ruleSetMap}
                referencedRuleSets={referencedRuleSets}
              />
            </div>
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-ink-900 text-white text-sm px-3 py-1.5 rounded-md shadow-pop">
          {toast}
        </div>
      )}

      {/* External file change notification */}
      {externalChange && path && (
        <div className="fixed bottom-6 left-6 bg-ink-800 dark:bg-ink-700 text-white text-sm px-4 py-2.5 rounded-lg shadow-pop flex items-center gap-3 z-50">
          <span className="text-amber-300">⚠</span>
          <span>File changed externally</span>
          <button
            className="text-accent font-medium hover:underline"
            onClick={() => doOpenPath(path)}
          >
            Reload
          </button>
          <button
            className="text-ink-400 hover:text-white ml-1"
            onClick={() => setExternalChange(false)}
            title="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      <ConfirmDialog
        open={!!pending}
        title={pending?.title ?? ""}
        message={pending?.message ?? ""}
        confirmText="Discard & Continue"
        danger
        onConfirm={() => {
          const p = pending;
          setPending(null);
          p?.run();
        }}
        onCancel={() => setPending(null)}
      />

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        themeMode={theme.mode}
        onThemeChange={theme.setMode}
        autoSave={autoSave}
        onAutoSaveChange={(v) => {
          setAutoSave(v);
          localStorage.setItem("surgekit.autoSave", v ? "true" : "false");
        }}
        surgeDir={surgeDir}
        onSurgeDirChange={(v) => {
          setSurgeDir(v);
          if (v) localStorage.setItem("surgekit.surgeDir", v);
          else localStorage.removeItem("surgekit.surgeDir");
        }}
      />
    </div>
    </TooltipProvider>
  );
}

interface EditorPaneProps {
  tab: TabId;
  config: SurgeConfig;
  mutate: (cfg: SurgeConfig) => void;
  issues: ReturnType<typeof validate>;
  jumpToRule: (i: number) => void;
  policies: string[];
  highlight: number | null;
  ruleSets: RuleSetBinding[];
  setRuleSets: (b: RuleSetBinding[]) => void;
  ruleSetMap: Record<string, import("./types").RuleItem[]>;
  referencedRuleSets: string[];
}

function EditorPane({
  tab,
  config,
  mutate,
  issues,
  jumpToRule,
  policies,
  highlight,
  ruleSets,
  setRuleSets,
  ruleSetMap,
  referencedRuleSets,
}: EditorPaneProps) {
  return (
    <section className="h-full overflow-auto p-5 space-y-3">
      <div key={tab} className="pane-enter space-y-3">
      {tab === "general" && (
        <>
          <h2 className="text-base font-semibold">[General]</h2>
          <p className="text-sm text-ink-500">General settings — DNS, log level, proxy bypass, etc.</p>
          <IssuesBanner issues={issues} scope="general" />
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
          <p className="text-sm text-ink-500">Proxy servers — supports structured editing and raw mode toggle.</p>
          <IssuesBanner issues={issues} scope="proxy" />
          <ProxyEditor
            items={config.proxy}
            onChange={(proxy) => mutate({ ...config, proxy })}
          />
        </>
      )}
      {tab === "group" && (
        <>
          <h2 className="text-base font-semibold">[Proxy Group]</h2>
          <p className="text-sm text-ink-500">Policy groups — select / url-test / fallback / load-balance. Members can be picked from proxies or other groups.</p>
          <IssuesBanner issues={issues} scope="group" />
          <ProxyGroupEditor
            items={config.proxy_group}
            availablePolicies={policies}
            onChange={(proxy_group) => mutate({ ...config, proxy_group })}
          />
        </>
      )}
      {tab === "rule" && (
        <>
          <h2 className="text-base font-semibold">[Rule]</h2>
          <p className="text-sm text-ink-500">Rules are matched in order. FINAL acts as the catch-all fallback.</p>
          <IssuesBanner issues={issues} scope="rule" onJumpToRule={jumpToRule} />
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
          <h2 className="text-base font-semibold">Rule Tester</h2>
          <p className="text-sm text-ink-500">
            Test the current rule list in order and jump to the first matching rule.
          </p>
          <RuleSetsPanel
            referenced={referencedRuleSets}
            bindings={ruleSets}
            onChange={setRuleSets}
          />
          <RuleTester
            rules={config.rule}
            ruleSets={ruleSetMap}
            onJumpTo={jumpToRule}
          />
        </>
      )}
      {tab === "other" && (
        <>
          <h2 className="text-base font-semibold">Other Sections</h2>
          <p className="text-sm text-ink-500">Unrecognized sections are preserved as-is.</p>
          {config.other_sections.length === 0 && (
            <Card className="py-10 text-center text-ink-400 text-sm">None</Card>
          )}
          {config.other_sections.map(([name, body], i) => (
            <Card key={i}>
              <div className="flex items-center px-3 py-2 border-b border-ink-100 dark:border-ink-800/60">
                <div className="font-mono text-sm">[{name}]</div>
              </div>
              <pre className="px-3 py-2 font-mono text-[12.5px] whitespace-pre overflow-auto max-h-[280px]">
                {body}
              </pre>
            </Card>
          ))}
        </>
      )}
      </div>
    </section>
  );
}
