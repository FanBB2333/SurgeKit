export interface KeyValue {
  key: string;
  value: string;
}

export interface ProxyItem {
  name: string;
  raw: string;
}

export interface ProxyGroupItem {
  name: string;
  raw: string;
}

export interface RuleItem {
  type: string;
  value: string;
  policy: string;
  options: string[];
  comment: string | null;
}

export interface SurgeConfig {
  general: KeyValue[];
  replica: KeyValue[];
  proxy: ProxyItem[];
  proxy_group: ProxyGroupItem[];
  rule: RuleItem[];
  other_sections: [string, string][];
}

export interface MatchResult {
  matched: boolean;
  index: number | null;
  rule: RuleItem | null;
  reason: string;
}

export const RULE_TYPES = [
  "DOMAIN",
  "DOMAIN-SUFFIX",
  "DOMAIN-KEYWORD",
  "DOMAIN-WILDCARD",
  "IP-CIDR",
  "IP-CIDR6",
  "GEOIP",
  "USER-AGENT",
  "URL-REGEX",
  "PROCESS-NAME",
  "DEST-PORT",
  "PROTOCOL",
  "RULE-SET",
  "FINAL",
] as const;

export function emptyConfig(): SurgeConfig {
  return {
    general: [],
    replica: [],
    proxy: [],
    proxy_group: [],
    rule: [],
    other_sections: [],
  };
}
