import { useEffect, useRef, useState } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";
import { parseConf, serializeConf } from "../api";
import { SurgeConfig } from "../types";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, Check, ChevronsRight } from "lucide-react";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

interface Props {
  config: SurgeConfig;
  onChange: (cfg: SurgeConfig) => void;
  isDark: boolean;
  onHide?: () => void;
}

const SURGE_THEME_LIGHT = "surgekit-light";
const SURGE_THEME_DARK = "surgekit-dark";

function defineThemes(monaco: Monaco) {
  monaco.editor.defineTheme(SURGE_THEME_LIGHT, {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "A8A294", fontStyle: "italic" },
      { token: "keyword", foreground: "B86846" },
      { token: "string", foreground: "6B6557" },
      { token: "number", foreground: "857F71" },
      { token: "type", foreground: "C97B5B", fontStyle: "bold" },
      { token: "tag", foreground: "C97B5B", fontStyle: "bold" },
    ],
    colors: {
      "editor.background": "#00000000",
      "editor.foreground": "#363229",
      "editorLineNumber.foreground": "#A8A294",
      "editorLineNumber.activeForeground": "#6B6557",
      "editor.selectionBackground": "#F5E8E0",
      "editor.lineHighlightBackground": "#F2EFE680",
      "editorCursor.foreground": "#C97B5B",
      "editorIndentGuide.background1": "#E6E1D3",
    },
  });
  monaco.editor.defineTheme(SURGE_THEME_DARK, {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "857F71", fontStyle: "italic" },
      { token: "keyword", foreground: "C97B5B" },
      { token: "string", foreground: "D2CCBB" },
      { token: "number", foreground: "A8A294" },
      { token: "type", foreground: "C97B5B", fontStyle: "bold" },
      { token: "tag", foreground: "C97B5B", fontStyle: "bold" },
    ],
    colors: {
      "editor.background": "#00000000",
      "editor.foreground": "#F2EFE6",
      "editorLineNumber.foreground": "#6B6557",
      "editorLineNumber.activeForeground": "#A8A294",
      "editor.selectionBackground": "#4F4A3F",
      "editor.lineHighlightBackground": "#2A262080",
      "editorCursor.foreground": "#C97B5B",
      "editorIndentGuide.background1": "#363229",
    },
  });
}

function registerSurgeLanguage(monaco: Monaco) {
  if (monaco.languages.getLanguages().some((l: { id: string }) => l.id === "surge")) return;
  monaco.languages.register({ id: "surge" });
  monaco.languages.setMonarchTokensProvider("surge", {
    defaultToken: "",
    tokenizer: {
      root: [
        [/^\s*#.*$/, "comment"],
        [/^\s*\/\/.*$/, "comment"],
        [/^\[[^\]]+\]/, "tag"],
        [/^[A-Z][A-Z0-9_-]+(?=\s*,)/, "type"],
        [/\b(DIRECT|REJECT|REJECT-TINYGIF|REJECT-DROP|FINAL)\b/, "keyword"],
        [/"([^"\\]|\\.)*"/, "string"],
        [/\b\d+\b/, "number"],
        [/=/, "operator"],
        [/,/, "delimiter"],
      ],
    },
  });
}

export function MonacoPreview({ config, onChange, isDark, onHide }: Props) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const externalUpdateRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Serialize config -> text whenever config changes externally
  useEffect(() => {
    let cancelled = false;
    serializeConf(config).then((t) => {
      if (cancelled) return;
      // Only update editor when text actually differs (avoid clobbering edits)
      if (t !== text) {
        externalUpdateRef.current = true;
        setText(t);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const handleEditorChange = (value: string | undefined) => {
    if (value === undefined) return;
    if (externalUpdateRef.current) {
      externalUpdateRef.current = false;
      setText(value);
      return;
    }
    setText(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const cfg = await parseConf(value);
        setParseError(null);
        onChange(cfg);
      } catch (e) {
        setParseError(String(e));
      }
    }, 400);
  };

  const handleMount: OnMount = (_editor, monaco) => {
    registerSurgeLanguage(monaco);
    defineThemes(monaco);
    monaco.editor.setTheme(isDark ? SURGE_THEME_DARK : SURGE_THEME_LIGHT);
  };

  // Re-apply theme when isDark toggles
  useEffect(() => {
    const m = (window as unknown as { monaco?: Monaco }).monaco;
    if (m) m.editor.setTheme(isDark ? SURGE_THEME_DARK : SURGE_THEME_LIGHT);
  }, [isDark]);

  return (
    <Card className="h-full flex flex-col overflow-hidden">
      <CardHeader>
        {onHide && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 -ml-1 text-ink-400 hover:text-ink-700 dark:hover:text-ink-100"
                onClick={onHide}
                aria-label="Hide preview"
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Hide preview</TooltipContent>
          </Tooltip>
        )}
        <CardTitle>Preview · Editable</CardTitle>
        {parseError && (
          <span className="text-[11px] text-destructive truncate" title={parseError}>
            parse error
          </span>
        )}
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="sm"
          className="h-7"
          onClick={() => {
            navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </CardHeader>
      <div className="flex-1 min-h-0">
        <Editor
          value={text}
          language="surge"
          onChange={handleEditorChange}
          onMount={handleMount}
          theme={isDark ? SURGE_THEME_DARK : SURGE_THEME_LIGHT}
          options={{
            fontSize: 12.5,
            fontFamily: "SF Mono, JetBrains Mono, Menlo, Consolas, monospace",
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            renderLineHighlight: "line",
            lineNumbersMinChars: 3,
            padding: { top: 8, bottom: 8 },
            smoothScrolling: true,
            cursorSmoothCaretAnimation: "on",
            wordWrap: "off",
            tabSize: 2,
            automaticLayout: true,
          }}
        />
      </div>
    </Card>
  );
}
