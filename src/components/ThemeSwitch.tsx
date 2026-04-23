import type { ThemeMode } from "../theme";
import { Sun, Moon, Monitor } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  mode: ThemeMode;
  onChange: (m: ThemeMode) => void;
}

const ICONS: Record<ThemeMode, React.ReactNode> = {
  light: <Sun className="h-4 w-4" />,
  dark: <Moon className="h-4 w-4" />,
  system: <Monitor className="h-4 w-4" />,
};

const LABELS: Record<ThemeMode, string> = {
  light: "浅色",
  dark: "深色",
  system: "跟随系统",
};

export function ThemeSwitch({ mode, onChange }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" title={`主题：${LABELS[mode]}`}>
          {ICONS[mode]}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        {(Object.keys(LABELS) as ThemeMode[]).map((m) => (
          <DropdownMenuItem
            key={m}
            className={cn("gap-2", m === mode && "text-accent")}
            onClick={() => onChange(m)}
          >
            <span className="w-4 flex justify-center">{ICONS[m]}</span>
            <span className="flex-1">{LABELS[m]}</span>
            {m === mode && <span className="text-xs text-accent">✓</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
