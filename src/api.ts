import { invoke } from "@tauri-apps/api/core";
import type { MatchResult, RuleItem, SurgeConfig } from "./types";

export const parseConf = (text: string): Promise<SurgeConfig> =>
  invoke("parse_conf", { text });

export const serializeConf = (config: SurgeConfig): Promise<string> =>
  invoke("serialize_conf", { config });

export const readConf = (path: string): Promise<string> =>
  invoke("read_conf", { path });

export const writeConf = (path: string, content: string): Promise<void> =>
  invoke("write_conf", { path, content });

export const testRules = (
  rules: RuleItem[],
  input: string,
  ruleSets?: Record<string, RuleItem[]>
): Promise<MatchResult> =>
  invoke("test_rules", { rules, input, ruleSets: ruleSets ?? null });

export const loadRuleSet = (path: string): Promise<RuleItem[]> =>
  invoke("load_rule_set", { path });
