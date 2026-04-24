import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { listSurgeProfiles, type ProfileEntry } from "../api";
import { ChevronDown, FilePlus2, FolderOpen, FileText, RefreshCw, Sparkles, FileCode2 } from "lucide-react";
import { basename } from "../recent";

interface Props {
  fileBaseName: string;
  dirty: boolean;
  recent: string[];
  customDir: string | null;
  onPick: (path: string) => void;
  onRemoveRecent: (path: string) => void;
  onNewEmpty: () => void;
  onNewFromSample: () => void;
  onOpen: () => void;
  onReload: () => void;
  hasPath: boolean;
}

export function ConfigMenu({
  fileBaseName,
  dirty,
  recent,
  customDir,
  onPick,
  onNewEmpty,
  onNewFromSample,
  onOpen,
  onReload,
  hasPath,
}: Props) {
  const [profiles, setProfiles] = useState<ProfileEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const list = await listSurgeProfiles(customDir);
      setProfiles(list);
    } catch {
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customDir]);

  return (
    <DropdownMenu onOpenChange={(o) => o && void refresh()}>
      <DropdownMenuTrigger asChild>
        <button
          data-no-drag
          className="group flex items-center gap-1.5 h-8 px-2 -mx-1 rounded-md hover:bg-ink-200/60 dark:hover:bg-ink-800/60 transition-colors text-sm text-ink-600 dark:text-ink-300 max-w-[320px] outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          title="Configuration menu"
        >
          <FileText className="h-3.5 w-3.5 text-ink-400 flex-none" />
          <span className="truncate">
            {fileBaseName}
            {dirty && <span className="text-accent"> •</span>}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-ink-400 flex-none transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[320px]">
        <DropdownMenuLabel inset className="text-[11px] uppercase tracking-wider text-ink-400">
          New
        </DropdownMenuLabel>
        <DropdownMenuItem onClick={onNewEmpty}>
          <FilePlus2 className="h-4 w-4 mr-2 text-ink-500" />
          Empty configuration
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onNewFromSample}>
          <Sparkles className="h-4 w-4 mr-2 text-ink-500" />
          New from sample
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuLabel inset className="text-[11px] uppercase tracking-wider text-ink-400">
          Open
        </DropdownMenuLabel>
        <DropdownMenuItem onClick={onOpen}>
          <FolderOpen className="h-4 w-4 mr-2 text-ink-500" />
          Open file…
        </DropdownMenuItem>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FileCode2 className="h-4 w-4 mr-2 text-ink-500" />
            Surge profiles
            <span className="ml-auto text-[11px] text-ink-400 font-mono">
              {loading ? "…" : profiles.length}
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent className="w-[360px] p-1">
              <DropdownMenuLabel className="px-2 py-1.5 text-[11px] uppercase tracking-wider text-ink-400 truncate">
                {customDir ?? "~/Library/Application Support/Surge/Profiles"}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {profiles.length === 0 && (
                <div className="px-2 py-4 text-sm text-ink-400 text-center">
                  {loading ? "Scanning…" : "No .conf files found"}
                </div>
              )}
              <ScrollArea className="max-h-[280px]">
                {profiles.map((p) => (
                  <DropdownMenuItem
                    key={p.path}
                    onClick={() => onPick(p.path)}
                    className="flex flex-col items-start gap-0.5 py-1.5"
                  >
                    <span className="font-medium text-sm leading-tight truncate w-full">
                      {p.name}
                    </span>
                    <span className="text-[11px] text-ink-400 font-mono leading-tight truncate w-full">
                      {p.path}
                    </span>
                  </DropdownMenuItem>
                ))}
              </ScrollArea>
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>

        {recent.length > 0 && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <FileText className="h-4 w-4 mr-2 text-ink-500" />
              Recent
              <span className="ml-auto text-[11px] text-ink-400 font-mono">
                {recent.length}
              </span>
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-[360px] p-1">
                <ScrollArea className="max-h-[280px]">
                  {recent.map((p) => (
                    <DropdownMenuItem
                      key={p}
                      onClick={() => onPick(p)}
                      className="flex flex-col items-start gap-0.5 py-1.5"
                    >
                      <span className="font-medium text-sm leading-tight truncate w-full">
                        {basename(p)}
                      </span>
                      <span className="text-[11px] text-ink-400 font-mono leading-tight truncate w-full">
                        {p}
                      </span>
                    </DropdownMenuItem>
                  ))}
                </ScrollArea>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
        )}

        {hasPath && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onReload}>
              <RefreshCw className="h-4 w-4 mr-2 text-ink-500" />
              Reload from disk
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
