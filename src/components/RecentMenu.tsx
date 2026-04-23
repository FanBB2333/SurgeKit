import { basename } from "../recent";
import { ChevronDown, Clock, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Props {
  recent: string[];
  onPick: (path: string) => void;
  onRemove: (path: string) => void;
}

export function RecentMenu({ recent, onPick, onRemove }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-6 rounded-l-none rounded-r-md border-l border-ink-200 dark:border-ink-700"
          disabled={recent.length === 0}
          title="Recent files"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[340px] p-0">
        <DropdownMenuLabel className="px-3 py-2 flex items-center gap-2">
          <Clock className="h-3.5 w-3.5" />
          Recent Files
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="max-h-[320px]">
          {recent.map((p) => (
            <div key={p} className="group flex items-center gap-1 px-1">
              <button
                className="flex-1 text-left px-2 py-1.5 rounded hover:bg-ink-100 dark:hover:bg-ink-800/60 text-sm"
                onClick={() => onPick(p)}
              >
                <div className="truncate font-medium">{basename(p)}</div>
                <div className="text-[11px] text-ink-400 truncate font-mono">{p}</div>
              </button>
              <button
                className="opacity-0 group-hover:opacity-100 w-6 h-6 text-ink-400 hover:text-red-500 rounded flex items-center justify-center"
                onClick={(e) => { e.stopPropagation(); onRemove(p); }}
                title="Remove from recents"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
