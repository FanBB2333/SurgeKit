import type { RuleItem, SurgeConfig } from "./types";

export interface Issue {
  level: "error" | "warn";
  scope: "general" | "proxy" | "group" | "rule";
  index?: number;
  message: string;
}

const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(\/(\d{1,2}))?$/;
const IPV6_RE = /^[0-9a-fA-F:]+(\/\d{1,3})?$/;

function validIPv4Cidr(v: string): boolean {
  const m = v.match(IPV4_RE);
  if (!m) return false;
  const parts = [m[1], m[2], m[3], m[4]].map(Number);
  if (parts.some((n) => n > 255)) return false;
  if (m[6] !== undefined) {
    const bits = Number(m[6]);
    if (bits > 32) return false;
  }
  return true;
}

function validIPv6Cidr(v: string): boolean {
  if (!IPV6_RE.test(v)) return false;
  const [addr, bitsStr] = v.split("/");
  if (!addr.includes(":")) return false;
  if (bitsStr !== undefined && Number(bitsStr) > 128) return false;
  return true;
}

export function validateRule(rule: RuleItem, policies: Set<string>, index: number): Issue[] {
  const out: Issue[] = [];
  if (rule.type !== "FINAL" && rule.value.trim() === "") {
    out.push({ level: "error", scope: "rule", index, message: `#${index + 1} ${rule.type} is missing a value` });
  }
  if (rule.policy.trim() === "") {
    out.push({ level: "error", scope: "rule", index, message: `#${index + 1} missing policy` });
  } else if (rule.type !== "RULE-SET" && !policies.has(rule.policy)) {
    out.push({
      level: "warn",
      scope: "rule",
      index,
      message: `#${index + 1} policy "${rule.policy}" is not defined in Proxy or Proxy Group`,
    });
  }
  if (rule.type === "IP-CIDR" && rule.value && !validIPv4Cidr(rule.value)) {
    out.push({ level: "warn", scope: "rule", index, message: `#${index + 1} suspicious IP-CIDR format: ${rule.value}` });
  }
  if (rule.type === "IP-CIDR6" && rule.value && !validIPv6Cidr(rule.value)) {
    out.push({ level: "warn", scope: "rule", index, message: `#${index + 1} suspicious IP-CIDR6 format: ${rule.value}` });
  }
  if (rule.type === "DEST-PORT" && rule.value && !/^[\d,\-\s]+$/.test(rule.value)) {
    out.push({ level: "warn", scope: "rule", index, message: `#${index + 1} DEST-PORT only accepts digits, commas, and hyphens` });
  }
  return out;
}

export function validate(config: SurgeConfig): Issue[] {
  const issues: Issue[] = [];

  const proxyNames = new Set<string>();
  config.proxy.forEach((p, i) => {
    if (!p.name.trim()) {
      issues.push({ level: "error", scope: "proxy", index: i, message: `Proxy #${i + 1} has no name` });
      return;
    }
    if (proxyNames.has(p.name)) {
      issues.push({ level: "error", scope: "proxy", index: i, message: `Duplicate proxy name: "${p.name}"` });
    }
    proxyNames.add(p.name);
    if (!p.raw.trim()) {
      issues.push({ level: "warn", scope: "proxy", index: i, message: `Proxy "${p.name}" has an empty definition` });
    }
  });

  const groupNames = new Set<string>();
  config.proxy_group.forEach((g, i) => {
    if (!g.name.trim()) {
      issues.push({ level: "error", scope: "group", index: i, message: `Policy group #${i + 1} has no name` });
      return;
    }
    if (groupNames.has(g.name)) {
      issues.push({ level: "error", scope: "group", index: i, message: `Duplicate policy group name: "${g.name}"` });
    }
    if (proxyNames.has(g.name)) {
      issues.push({ level: "warn", scope: "group", index: i, message: `Policy group name "${g.name}" conflicts with a proxy name` });
    }
    groupNames.add(g.name);
  });

  const policies = new Set<string>(["DIRECT", "REJECT", "REJECT-TINYGIF", "REJECT-DROP"]);
  proxyNames.forEach((n) => policies.add(n));
  groupNames.forEach((n) => policies.add(n));

  const seenKeys = new Set<string>();
  config.general.forEach((kv, i) => {
    if (!kv.key.trim()) {
      issues.push({ level: "warn", scope: "general", index: i, message: `Row ${i + 1} has an empty key` });
      return;
    }
    if (seenKeys.has(kv.key)) {
      issues.push({ level: "warn", scope: "general", index: i, message: `[General] duplicate key: "${kv.key}"` });
    }
    seenKeys.add(kv.key);
  });

  config.rule.forEach((r, i) => {
    issues.push(...validateRule(r, policies, i));
  });

  const hasFinal = config.rule.some((r) => r.type === "FINAL");
  if (config.rule.length > 0 && !hasFinal) {
    issues.push({ level: "warn", scope: "rule", message: "No FINAL rule set — unmatched traffic will use the default policy" });
  }

  return issues;
}
