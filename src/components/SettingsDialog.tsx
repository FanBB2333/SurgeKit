import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { surgeProfilesDir } from "../api";
import type { ThemeMode } from "../theme";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  themeMode: ThemeMode;
  onThemeChange: (m: ThemeMode) => void;
  autoSave: boolean;
  onAutoSaveChange: (v: boolean) => void;
  surgeDir: string | null;
  onSurgeDirChange: (v: string | null) => void;
}

export function SettingsDialog({
  open,
  onOpenChange,
  themeMode,
  onThemeChange,
  autoSave,
  onAutoSaveChange,
  surgeDir,
  onSurgeDirChange,
}: Props) {
  const [dirInput, setDirInput] = useState<string>(surgeDir ?? "");
  const [defaultDir, setDefaultDir] = useState<string>("");

  useEffect(() => {
    setDirInput(surgeDir ?? "");
  }, [surgeDir]);

  useEffect(() => {
    if (!open) return;
    void surgeProfilesDir(null).then((d) => {
      if (d) setDefaultDir(d);
    });
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Preferences are stored locally in this browser profile.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          <Row
            label="Appearance"
            hint="Choose light, dark, or follow system setting."
          >
            <Select value={themeMode} onValueChange={(v) => onThemeChange(v as ThemeMode)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </Row>

          <Row
            label="Auto-save"
            hint="Silently save the current file 1.5s after the last edit."
          >
            <button
              type="button"
              role="switch"
              aria-checked={autoSave}
              onClick={() => onAutoSaveChange(!autoSave)}
              className={
                "relative inline-flex h-6 w-11 items-center rounded-full transition-colors " +
                (autoSave ? "bg-accent" : "bg-ink-300 dark:bg-ink-700")
              }
            >
              <span
                className={
                  "inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] " +
                  (autoSave ? "translate-x-5" : "translate-x-0.5")
                }
              />
            </button>
          </Row>

          <Row
            label="Surge profiles directory"
            hint={`Where to look for .conf files. Leave empty to use the default${
              defaultDir ? ` (${defaultDir})` : ""
            }.`}
          >
            <div className="flex items-center gap-2 w-full">
              <Input
                mono
                className="flex-1"
                value={dirInput}
                placeholder={defaultDir || "~/Library/Application Support/Surge/Profiles"}
                onChange={(e) => setDirInput(e.target.value)}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-8"
                onClick={() => onSurgeDirChange(dirInput.trim() || null)}
              >
                Apply
              </Button>
            </div>
          </Row>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-[12px] text-ink-500 mt-0.5 leading-relaxed">{hint}</div>
      </div>
      <div className="flex-none flex items-center">{children}</div>
    </div>
  );
}
