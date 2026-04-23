use serde::{Deserialize, Serialize};

use crate::parser::RuleItem;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MatchResult {
    pub matched: bool,
    pub index: Option<usize>,
    pub rule: Option<RuleItem>,
    pub reason: String,
}

fn host_matches_suffix(host: &str, suffix: &str) -> bool {
    let host = host.to_lowercase();
    let suffix = suffix.to_lowercase();
    host == suffix || host.ends_with(&format!(".{}", suffix))
}

fn host_matches_keyword(host: &str, keyword: &str) -> bool {
    host.to_lowercase().contains(&keyword.to_lowercase())
}

fn host_matches_wildcard(host: &str, pattern: &str) -> bool {
    // Surge wildcard: * matches any chars except dot, ? matches single char.
    // Simple implementation: convert to regex-like check.
    let host = host.to_lowercase();
    let pattern = pattern.to_lowercase();
    let mut hi = 0usize;
    let mut pi = 0usize;
    let hb = host.as_bytes();
    let pb = pattern.as_bytes();
    let mut star_h: Option<usize> = None;
    let mut star_p: Option<usize> = None;
    while hi < hb.len() {
        if pi < pb.len() && (pb[pi] == b'?' || pb[pi] == hb[hi]) {
            hi += 1;
            pi += 1;
        } else if pi < pb.len() && pb[pi] == b'*' {
            star_p = Some(pi);
            star_h = Some(hi);
            pi += 1;
        } else if let (Some(sp), Some(sh)) = (star_p, star_h) {
            pi = sp + 1;
            star_h = Some(sh + 1);
            hi = sh + 1;
        } else {
            return false;
        }
    }
    while pi < pb.len() && pb[pi] == b'*' {
        pi += 1;
    }
    pi == pb.len()
}

fn ip_v4_to_u32(s: &str) -> Option<u32> {
    let parts: Vec<&str> = s.split('.').collect();
    if parts.len() != 4 {
        return None;
    }
    let mut acc: u32 = 0;
    for p in parts {
        let n: u32 = p.parse().ok()?;
        if n > 255 {
            return None;
        }
        acc = (acc << 8) | n;
    }
    Some(acc)
}

fn cidr_v4_matches(ip: &str, cidr: &str) -> bool {
    let ip_n = match ip_v4_to_u32(ip) {
        Some(n) => n,
        None => return false,
    };
    let (addr, bits) = match cidr.split_once('/') {
        Some((a, b)) => (a, b.parse::<u32>().unwrap_or(0)),
        None => (cidr, 32),
    };
    let net_n = match ip_v4_to_u32(addr) {
        Some(n) => n,
        None => return false,
    };
    if bits == 0 {
        return true;
    }
    if bits > 32 {
        return false;
    }
    let mask: u32 = if bits == 32 { 0xffffffff } else { (!0u32) << (32 - bits) };
    (ip_n & mask) == (net_n & mask)
}

fn is_ipv4(s: &str) -> bool {
    ip_v4_to_u32(s).is_some()
}

/// Test an input against a list of rules. Input may be a bare domain, URL, or IP.
pub fn test(rules: &[RuleItem], input: &str) -> MatchResult {
    let trimmed = input.trim();
    // Parse input: extract host and detect IP
    let without_scheme = trimmed
        .strip_prefix("http://")
        .or_else(|| trimmed.strip_prefix("https://"))
        .unwrap_or(trimmed);
    let host_and_path = without_scheme.trim_start_matches('/');
    let host = host_and_path
        .split(|c| c == '/' || c == '?' || c == '#')
        .next()
        .unwrap_or("");
    let host = host.split(':').next().unwrap_or(host);
    let input_is_ip = is_ipv4(host);

    for (idx, rule) in rules.iter().enumerate() {
        let t = rule.rule_type.as_str();
        let v = rule.value.as_str();
        let hit: Option<String> = match t {
            "DOMAIN" => {
                if host.to_lowercase() == v.to_lowercase() {
                    Some(format!("host equals {}", v))
                } else {
                    None
                }
            }
            "DOMAIN-SUFFIX" => {
                if host_matches_suffix(host, v) {
                    Some(format!("host ends with .{0} or equals {0}", v))
                } else {
                    None
                }
            }
            "DOMAIN-KEYWORD" => {
                if host_matches_keyword(host, v) {
                    Some(format!("host contains '{}'", v))
                } else {
                    None
                }
            }
            "DOMAIN-WILDCARD" | "HOST-WILDCARD" | "URL-REGEX" => {
                if host_matches_wildcard(host, v) {
                    Some(format!("host matches wildcard {}", v))
                } else {
                    None
                }
            }
            "IP-CIDR" | "IP-CIDR6" => {
                if input_is_ip && cidr_v4_matches(host, v) {
                    Some(format!("ip in {}", v))
                } else {
                    None
                }
            }
            "GEOIP" => {
                // Without geoip database, skip — only matches when user explicitly passes a tag
                if trimmed.eq_ignore_ascii_case(&format!("geoip:{}", v)) {
                    Some(format!("geoip tag {}", v))
                } else {
                    None
                }
            }
            "FINAL" => Some("fallthrough to FINAL".to_string()),
            _ => None,
        };
        if let Some(reason) = hit {
            return MatchResult {
                matched: true,
                index: Some(idx),
                rule: Some(rule.clone()),
                reason,
            };
        }
    }

    MatchResult {
        matched: false,
        index: None,
        rule: None,
        reason: "no rule matched (no FINAL present)".to_string(),
    }
}
