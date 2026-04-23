import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { ExternalLink, ChevronDown } from "lucide-react";
import { openInIde } from "../api";

interface Props {
  path: string | null;
  onFlash: (msg: string) => void;
}

interface IdeOption {
  key: string;
  label: string;
}

const IDES: IdeOption[] = [
  { key: "vscode", label: "Visual Studio Code" },
  { key: "cursor", label: "Cursor" },
  { key: "zed", label: "Zed" },
  { key: "sublime", label: "Sublime Text" },
  { key: "webstorm", label: "WebStorm" },
  { key: "intellij", label: "IntelliJ IDEA" },
  { key: "nova", label: "Nova" },
  { key: "textmate", label: "TextMate" },
  { key: "bbedit", label: "BBEdit" },
];

const STORAGE_KEY = "surgekit.preferredIde";

export function OpenInIdeMenu({ path, onFlash }: Props) {
  const [preferred, setPreferred] = useState<string>(
    () => localStorage.getItem(STORAGE_KEY) || "vscode"
  );

  const disabled = !path;

  const launch = async (ide: string) => {
    if (!path) {
      onFlash("Save the file first");
      return;
    }
    setPreferred(ide);
    localStorage.setItem(STORAGE_KEY, ide);
    try {
      await openInIde(path, ide);
      const label = IDES.find((i) => i.key === ide)?.label ?? ide;
      onFlash(`Opened in ${label}`);
    } catch (e) {
      onFlash(`Failed to open: ${e}`);
    }
  };

  const preferredLabel =
    IDES.find((i) => i.key === preferred)?.label ?? "Visual Studio Code";

  return (
    <div className="flex items-stretch">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="default"
            className="h-8 px-2.5 text-xs rounded-r-none border-r-0"
            disabled={disabled}
            onClick={() => launch(preferred)}
          >
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
            Open in IDE
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {disabled
            ? "Save the file first to open it in an IDE"
            : `Open in ${preferredLabel}`}
        </TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-6 rounded-l-none px-0"
            disabled={disabled}
            aria-label="Choose IDE"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[220px]">
          <DropdownMenuLabel inset className="text-[11px] uppercase tracking-wider text-ink-400">
            Open current file in
          </DropdownMenuLabel>
          {IDES.map((ide) => (
            <DropdownMenuItem
              key={ide.key}
              onClick={() => launch(ide.key)}
              className="justify-between"
            >
              <span>{ide.label}</span>
              {ide.key === preferred && (
                <span className="text-[10px] text-accent font-medium">default</span>
              )}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => launch("default")}>
            System default
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
