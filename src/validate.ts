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
    out.push({ level: "error", scope: "rule", index, message: `#${index + 1} ${rule.type} 缺少值` });
  }
  if (rule.policy.trim() === "") {
    out.push({ level: "error", scope: "rule", index, message: `#${index + 1} 缺少 policy` });
  } else if (rule.type !== "RULE-SET" && !policies.has(rule.policy)) {
    out.push({
      level: "warn",
      scope: "rule",
      index,
      message: `#${index + 1} policy "${rule.policy}" 未在 Proxy/Proxy Group 中定义`,
    });
  }
  if (rule.type === "IP-CIDR" && rule.value && !validIPv4Cidr(rule.value)) {
    out.push({ level: "warn", scope: "rule", index, message: `#${index + 1} IP-CIDR 格式可疑: ${rule.value}` });
  }
  if (rule.type === "IP-CIDR6" && rule.value && !validIPv6Cidr(rule.value)) {
    out.push({ level: "warn", scope: "rule", index, message: `#${index + 1} IP-CIDR6 格式可疑: ${rule.value}` });
  }
  if (rule.type === "DEST-PORT" && rule.value && !/^[\d,\-\s]+$/.test(rule.value)) {
    out.push({ level: "warn", scope: "rule", index, message: `#${index + 1} DEST-PORT 仅接受数字、逗号、短横线` });
  }
  return out;
}

export function validate(config: SurgeConfig): Issue[] {
  const issues: Issue[] = [];

  const proxyNames = new Set<string>();
  config.proxy.forEach((p, i) => {
    if (!p.name.trim()) {
      issues.push({ level: "error", scope: "proxy", index: i, message: `第 ${i + 1} 个节点名称为空` });
      return;
    }
    if (proxyNames.has(p.name)) {
      issues.push({ level: "error", scope: "proxy", index: i, message: `节点名 "${p.name}" 重复` });
    }
    proxyNames.add(p.name);
    if (!p.raw.trim()) {
      issues.push({ level: "warn", scope: "proxy", index: i, message: `节点 "${p.name}" 的定义为空` });
    }
  });

  const groupNames = new Set<string>();
  config.proxy_group.forEach((g, i) => {
    if (!g.name.trim()) {
      issues.push({ level: "error", scope: "group", index: i, message: `第 ${i + 1} 个策略组名称为空` });
      return;
    }
    if (groupNames.has(g.name)) {
      issues.push({ level: "error", scope: "group", index: i, message: `策略组名 "${g.name}" 重复` });
    }
    if (proxyNames.has(g.name)) {
      issues.push({ level: "warn", scope: "group", index: i, message: `策略组名 "${g.name}" 与节点同名` });
    }
    groupNames.add(g.name);
  });

  const policies = new Set<string>(["DIRECT", "REJECT", "REJECT-TINYGIF", "REJECT-DROP"]);
  proxyNames.forEach((n) => policies.add(n));
  groupNames.forEach((n) => policies.add(n));

  const seenKeys = new Set<string>();
  config.general.forEach((kv, i) => {
    if (!kv.key.trim()) {
      issues.push({ level: "warn", scope: "general", index: i, message: `第 ${i + 1} 行 key 为空` });
      return;
    }
    if (seenKeys.has(kv.key)) {
      issues.push({ level: "warn", scope: "general", index: i, message: `[General] 重复键 "${kv.key}"` });
    }
    seenKeys.add(kv.key);
  });

  config.rule.forEach((r, i) => {
    issues.push(...validateRule(r, policies, i));
  });

  const hasFinal = config.rule.some((r) => r.type === "FINAL");
  if (config.rule.length > 0 && !hasFinal) {
    issues.push({ level: "warn", scope: "rule", message: "未设置 FINAL 规则，未命中流量将走默认策略" });
  }

  return issues;
}
