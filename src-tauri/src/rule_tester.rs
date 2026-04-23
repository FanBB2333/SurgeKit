use std::collections::HashMap;

use serde::{Deserialize, Serialize};

use crate::parser::RuleItem;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MatchResult {
    pub matched: bool,
    pub index: Option<usize>,
    pub rule: Option<RuleItem>,
    pub reason: String,
}

/// Parsed representation of a tester input string.
#[derive(Debug, Clone, Default)]
struct TestInput {
    host: String,
    is_ipv4: bool,
    is_ipv6: bool,
    url: Option<String>,
    dest_port: Option<u16>,
    process: Option<String>,
    protocol: Option<String>,
    user_agent: Option<String>,
    geoip_tag: Option<String>,
}

fn host_matches_suffix(host: &str, suffix: &str) -> bool {
    let host = host.to_lowercase();
    let suffix = suffix.to_lowercase();
    host == suffix || host.ends_with(&format!(".{}", suffix))
}

fn host_matches_keyword(host: &str, keyword: &str) -> bool {
    host.to_lowercase().contains(&keyword.to_lowercase())
}

fn wildcard_match(text: &str, pattern: &str) -> bool {
    let text = text.to_lowercase();
    let pattern = pattern.to_lowercase();
    let mut hi = 0usize;
    let mut pi = 0usize;
    let hb = text.as_bytes();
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

fn ipv4_to_u32(s: &str) -> Option<u32> {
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

fn ipv4_cidr_matches(ip: &str, cidr: &str) -> bool {
    let ip_n = match ipv4_to_u32(ip) {
        Some(n) => n,
        None => return false,
    };
    let (addr, bits) = match cidr.split_once('/') {
        Some((a, b)) => (a, b.parse::<u32>().unwrap_or(0)),
        None => (cidr, 32),
    };
    let net_n = match ipv4_to_u32(addr) {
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

/// Parse an IPv6 string (no brackets, may contain ::) into a u128.
fn ipv6_to_u128(s: &str) -> Option<u128> {
    let s = s.trim();
    if s.is_empty() {
        return None;
    }
    // Handle "::" (shorthand)
    let (left_str, right_str) = match s.find("::") {
        Some(idx) => (&s[..idx], &s[idx + 2..]),
        None => (s, ""),
    };

    let parse_group = |g: &str| -> Option<u16> { u16::from_str_radix(g, 16).ok() };

    let left: Vec<&str> = if left_str.is_empty() {
        vec![]
    } else {
        left_str.split(':').collect()
    };
    let right: Vec<&str> = if right_str.is_empty() {
        vec![]
    } else {
        right_str.split(':').collect()
    };

    if left.len() + right.len() > 8 {
        return None;
    }
    let had_double_colon = s.contains("::");
    if !had_double_colon && left.len() + right.len() != 8 {
        return None;
    }

    let zeros_needed = 8 - left.len() - right.len();
    let mut groups: Vec<u16> = Vec::with_capacity(8);
    for g in &left {
        groups.push(parse_group(g)?);
    }
    for _ in 0..zeros_needed {
        groups.push(0);
    }
    for g in &right {
        groups.push(parse_group(g)?);
    }
    if groups.len() != 8 {
        return None;
    }

    let mut acc: u128 = 0;
    for g in groups {
        acc = (acc << 16) | (g as u128);
    }
    Some(acc)
}

fn ipv6_cidr_matches(ip: &str, cidr: &str) -> bool {
    let ip_n = match ipv6_to_u128(ip) {
        Some(n) => n,
        None => return false,
    };
    let (addr, bits) = match cidr.split_once('/') {
        Some((a, b)) => (a, b.parse::<u32>().unwrap_or(0)),
        None => (cidr, 128),
    };
    let net_n = match ipv6_to_u128(addr) {
        Some(n) => n,
        None => return false,
    };
    if bits == 0 {
        return true;
    }
    if bits > 128 {
        return false;
    }
    let mask: u128 = if bits == 128 {
        u128::MAX
    } else {
        (!0u128) << (128 - bits)
    };
    (ip_n & mask) == (net_n & mask)
}

fn is_ipv4(s: &str) -> bool {
    ipv4_to_u32(s).is_some()
}

fn is_ipv6(s: &str) -> bool {
    ipv6_to_u128(s).is_some() && s.contains(':')
}

/// Parse input, supporting:
///   example.com
///   https://example.com/path
///   192.168.1.1
///   2001:db8::1
///   [2001:db8::1]:443
///   port:443              → dest-port
///   process:curl          → process-name
///   protocol:tls          → protocol
///   ua:Mozilla/5.0...     → user-agent
///   geoip:CN              → geoip
/// Tokens can be combined with spaces or semicolons: "https://x.com port:443 process:curl"
fn parse_input(raw: &str) -> TestInput {
    let mut out = TestInput::default();
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return out;
    }

    let mut main_host: Option<String> = None;

    for tok in trimmed.split(|c: char| c == ' ' || c == ';' || c == '\t').filter(|t| !t.is_empty()) {
        let lower = tok.to_ascii_lowercase();
        if let Some(v) = lower.strip_prefix("port:").or_else(|| lower.strip_prefix("dest-port:")) {
            if let Ok(p) = v.parse::<u16>() {
                out.dest_port = Some(p);
            }
            continue;
        }
        if let Some(v) = tok.strip_prefix("process:").or_else(|| tok.strip_prefix("PROCESS:")) {
            out.process = Some(v.to_string());
            continue;
        }
        if let Some(v) = tok.strip_prefix("protocol:").or_else(|| tok.strip_prefix("PROTOCOL:")) {
            out.protocol = Some(v.to_ascii_lowercase());
            continue;
        }
        if let Some(v) = tok.strip_prefix("ua:").or_else(|| tok.strip_prefix("UA:")) {
            out.user_agent = Some(v.to_string());
            continue;
        }
        if let Some(v) = tok.strip_prefix("geoip:").or_else(|| tok.strip_prefix("GEOIP:")) {
            out.geoip_tag = Some(v.to_ascii_uppercase());
            continue;
        }
        // Otherwise treat as host / URL (only the first)
        if main_host.is_none() {
            let url_stripped = tok
                .strip_prefix("http://")
                .or_else(|| tok.strip_prefix("https://"));
            let is_url = url_stripped.is_some();
            if is_url {
                out.url = Some(tok.to_string());
                // Infer protocol from scheme if not explicitly set
                if out.protocol.is_none() {
                    if tok.starts_with("https") {
                        out.protocol = Some("tls".into());
                    } else {
                        out.protocol = Some("http".into());
                    }
                }
            }
            let rest = url_stripped.unwrap_or(tok).trim_start_matches('/');
            let host_path = rest
                .split(|c| c == '/' || c == '?' || c == '#')
                .next()
                .unwrap_or("");
            // Handle [ipv6]:port
            let host = if let Some(stripped) = host_path.strip_prefix('[') {
                let end = stripped.find(']');
                match end {
                    Some(i) => {
                        let h = &stripped[..i];
                        let after = &stripped[i + 1..];
                        if let Some(p) = after.strip_prefix(':') {
                            if let Ok(n) = p.parse::<u16>() {
                                if out.dest_port.is_none() {
                                    out.dest_port = Some(n);
                                }
                            }
                        }
                        h.to_string()
                    }
                    None => host_path.to_string(),
                }
            } else if host_path.matches(':').count() == 1 {
                // host:port (ipv4 or domain)
                let (h, p) = host_path.split_once(':').unwrap();
                if let Ok(n) = p.parse::<u16>() {
                    if out.dest_port.is_none() {
                        out.dest_port = Some(n);
                    }
                }
                h.to_string()
            } else {
                host_path.to_string()
            };
            main_host = Some(host);
        }
    }

    if let Some(h) = main_host {
        out.is_ipv4 = is_ipv4(&h);
        out.is_ipv6 = !out.is_ipv4 && is_ipv6(&h);
        out.host = h;
    }
    out
}

fn match_single(rule: &RuleItem, parsed: &TestInput) -> Option<String> {
    let t = rule.rule_type.as_str();
    let v = rule.value.as_str();
    match t {
            "DOMAIN" => (parsed.host.eq_ignore_ascii_case(v))
                .then(|| format!("host equals {}", v)),
            "DOMAIN-SUFFIX" => host_matches_suffix(&parsed.host, v)
                .then(|| format!("host ends with .{0} or equals {0}", v)),
            "DOMAIN-KEYWORD" => host_matches_keyword(&parsed.host, v)
                .then(|| format!("host contains '{}'", v)),
            "DOMAIN-WILDCARD" | "HOST-WILDCARD" => wildcard_match(&parsed.host, v)
                .then(|| format!("host matches wildcard {}", v)),
            "URL-REGEX" => {
                let target = parsed.url.as_deref().unwrap_or(&parsed.host);
                wildcard_match(target, v).then(|| format!("url matches {}", v))
            }
            "USER-AGENT" => parsed
                .user_agent
                .as_ref()
                .and_then(|ua| wildcard_match(ua, v).then(|| format!("ua matches {}", v))),
            "IP-CIDR" => (parsed.is_ipv4 && ipv4_cidr_matches(&parsed.host, v))
                .then(|| format!("ip in {}", v)),
            "IP-CIDR6" => (parsed.is_ipv6 && ipv6_cidr_matches(&parsed.host, v))
                .then(|| format!("ipv6 in {}", v)),
            "DEST-PORT" => parsed.dest_port.and_then(|p| {
                let hit = v.split(',').any(|part| {
                    let part = part.trim();
                    if let Some((a, b)) = part.split_once('-') {
                        a.parse::<u16>().ok().zip(b.parse::<u16>().ok())
                            .map(|(lo, hi)| p >= lo && p <= hi)
                            .unwrap_or(false)
                    } else {
                        part.parse::<u16>().ok() == Some(p)
                    }
                });
                hit.then(|| format!("port {} matches {}", p, v))
            }),
            "PROTOCOL" => parsed
                .protocol
                .as_ref()
                .and_then(|p| (p == &v.to_ascii_lowercase()).then(|| format!("protocol = {}", v))),
            "PROCESS-NAME" => parsed
                .process
                .as_ref()
                .and_then(|p| (p == v).then(|| format!("process = {}", v))),
            "GEOIP" => parsed
                .geoip_tag
                .as_ref()
                .and_then(|g| (g == &v.to_ascii_uppercase()).then(|| format!("geoip = {}", v))),
            "RULE-SET" => None, // Handled at a higher level
            "FINAL" => Some("fallthrough to FINAL".to_string()),
            _ => None,
    }
}

#[cfg(test)]
pub fn test(rules: &[RuleItem], input: &str) -> MatchResult {
    test_with_sets(rules, input, &HashMap::new())
}

/// Like `test`, but for RULE-SET entries the caller can provide a map from the
/// rule's value (the set reference) to a list of parsed sub-rules. Sub-rules
/// without a policy inherit the parent RULE-SET's policy.
pub fn test_with_sets(
    rules: &[RuleItem],
    input: &str,
    sets: &HashMap<String, Vec<RuleItem>>,
) -> MatchResult {
    let parsed = parse_input(input);
    let mut had_unresolved_set = false;

    for (idx, rule) in rules.iter().enumerate() {
        if rule.rule_type == "RULE-SET" {
            match sets.get(&rule.value) {
                Some(sub_rules) => {
                    for (sub_idx, sub) in sub_rules.iter().enumerate() {
                        if let Some(reason) = match_single(sub, &parsed) {
                            // Promote to parent's policy
                            let mut merged = sub.clone();
                            merged.policy = rule.policy.clone();
                            return MatchResult {
                                matched: true,
                                index: Some(idx),
                                rule: Some(merged),
                                reason: format!(
                                    "{} (RULE-SET {} #{})",
                                    reason,
                                    rule.value,
                                    sub_idx + 1
                                ),
                            };
                        }
                    }
                }
                None => {
                    had_unresolved_set = true;
                }
            }
            continue;
        }
        if let Some(reason) = match_single(rule, &parsed) {
            return MatchResult {
                matched: true,
                index: Some(idx),
                rule: Some(rule.clone()),
                reason,
            };
        }
    }

    let reason = if had_unresolved_set {
        "no rule matched. Some RULE-SET entries were unresolved — load them in the tester to include."
    } else {
        "no rule matched (no FINAL present)"
    };
    MatchResult {
        matched: false,
        index: None,
        rule: None,
        reason: reason.to_string(),
    }
}
