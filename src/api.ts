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

export interface ProfileEntry {
  path: string;
  name: string;
}

export const surgeProfilesDir = (custom?: string | null): Promise<string | null> =>
  invoke("surge_profiles_dir", { custom: custom ?? null });

export const listSurgeProfiles = (custom?: string | null): Promise<ProfileEntry[]> =>
  invoke("list_surge_profiles", { custom: custom ?? null });

export const createEmptyConf = (path: string, content: string): Promise<void> =>
  invoke("create_empty_conf", { path, content });

export const openInIde = (path: string, ide: string): Promise<void> =>
  invoke("open_in_ide", { path, ide });
