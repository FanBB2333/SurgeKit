import type { KeyValue } from "./types";

/** Common proxy protocol types supported by Surge. */
export const PROXY_TYPES = [
  "direct",
  "reject",
  "http",
  "https",
  "socks5",
  "socks5-tls",
  "ss",
  "vmess",
  "vless",
  "trojan",
  "snell",
  "tuic",
  "hysteria2",
  "wireguard",
  "external",
] as const;

export const GROUP_TYPES = [
  "select",
  "url-test",
  "fallback",
  "load-balance",
  "smart",
  "ssid",
  "subnet",
  "external",
] as const;

export interface ProxyStruct {
  type: string;
  host: string;
  port: string;
  params: KeyValue[];
}

export interface GroupStruct {
  type: string;
  members: string[];
  params: KeyValue[];
}

/** Split a Surge value line on commas, trimming tokens. */
function splitTokens(raw: string): string[] {
  return raw.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
}

function splitKV(token: string): KeyValue | null {
  const i = token.indexOf("=");
  if (i < 0) return null;
  return {
    key: token.slice(0, i).trim(),
    value: token.slice(i + 1).trim(),
  };
}

/** DIRECT / REJECT are standalone; host/port not required. */
function isStandaloneProxyType(t: string): boolean {
  return t === "direct" || t === "reject";
}

export function parseProxyRaw(raw: string): ProxyStruct {
  const toks = splitTokens(raw);
  if (toks.length === 0) {
    return { type: "direct", host: "", port: "", params: [] };
  }
  const type = toks[0].toLowerCase();
  if (isStandaloneProxyType(type)) {
    const params: KeyValue[] = [];
    for (const t of toks.slice(1)) {
      const kv = splitKV(t);
      if (kv) params.push(kv);
    }
    return { type, host: "", port: "", params };
  }
  const host = toks[1] ?? "";
  const port = toks[2] ?? "";
  const params: KeyValue[] = [];
  for (const t of toks.slice(3)) {
    const kv = splitKV(t);
    if (kv) params.push(kv);
    // unparseable positional tokens are dropped; rare in real configs
  }
  return { type, host, port, params };
}

export function serializeProxy(p: ProxyStruct): string {
  const parts: string[] = [p.type];
  if (!isStandaloneProxyType(p.type)) {
    parts.push(p.host, p.port);
  }
  for (const kv of p.params) {
    if (kv.key.trim() === "") continue;
    parts.push(`${kv.key}=${kv.value}`);
  }
  return parts.join(", ");
}

export function parseGroupRaw(raw: string): GroupStruct {
  const toks = splitTokens(raw);
  if (toks.length === 0) {
    return { type: "select", members: [], params: [] };
  }
  const type = toks[0].toLowerCase();
  const members: string[] = [];
  const params: KeyValue[] = [];
  for (const t of toks.slice(1)) {
    const kv = splitKV(t);
    if (kv) params.push(kv);
    else members.push(t);
  }
  return { type, members, params };
}

export function serializeGroup(g: GroupStruct): string {
  const parts: string[] = [g.type, ...g.members.filter((m) => m.trim() !== "")];
  for (const kv of g.params) {
    if (kv.key.trim() === "") continue;
    parts.push(`${kv.key}=${kv.value}`);
  }
  return parts.join(", ");
}

/** Recommended params per group type — shown as quick-add chips. */
export const GROUP_HINT_PARAMS: Record<string, string[]> = {
  "url-test": ["url", "interval", "tolerance", "timeout"],
  fallback: ["url", "interval", "timeout"],
  "load-balance": ["url", "interval", "persistent"],
  smart: ["url", "interval"],
};
