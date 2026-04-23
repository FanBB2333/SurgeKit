use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeyValue {
    pub key: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProxyItem {
    pub name: String,
    pub raw: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProxyGroupItem {
    pub name: String,
    pub raw: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuleItem {
    #[serde(rename = "type")]
    pub rule_type: String,
    pub value: String,
    pub policy: String,
    pub options: Vec<String>,
    pub comment: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SurgeConfig {
    pub general: Vec<KeyValue>,
    pub replica: Vec<KeyValue>,
    pub proxy: Vec<ProxyItem>,
    pub proxy_group: Vec<ProxyGroupItem>,
    pub rule: Vec<RuleItem>,
    /// Unknown sections preserved verbatim: (section_name, raw_block_text)
    pub other_sections: Vec<(String, String)>,
}

fn strip_comment(line: &str) -> (&str, Option<&str>) {
    // Surge inline comments can start with // or #
    let mut comment_start: Option<usize> = None;
    let bytes = line.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        let c = bytes[i];
        if c == b'#' {
            comment_start = Some(i);
            break;
        }
        if c == b'/' && i + 1 < bytes.len() && bytes[i + 1] == b'/' {
            comment_start = Some(i);
            break;
        }
        i += 1;
    }
    match comment_start {
        Some(idx) => (line[..idx].trim_end(), Some(line[idx..].trim_start())),
        None => (line.trim_end(), None),
    }
}

fn parse_rule_line(line: &str) -> Option<RuleItem> {
    let (content, comment) = strip_comment(line);
    let content = content.trim();
    if content.is_empty() {
        return None;
    }
    let parts: Vec<&str> = content.split(',').map(|p| p.trim()).collect();
    if parts.is_empty() {
        return None;
    }
    let rule_type = parts[0].to_uppercase();
    let (value, policy_idx) = if rule_type == "FINAL" {
        (String::new(), 1usize)
    } else if parts.len() < 3 {
        return None;
    } else {
        (parts[1].to_string(), 2usize)
    };
    let policy = parts.get(policy_idx).map(|s| s.to_string()).unwrap_or_default();
    let options = parts
        .iter()
        .skip(policy_idx + 1)
        .map(|s| s.to_string())
        .collect();
    Some(RuleItem {
        rule_type,
        value,
        policy,
        options,
        comment: comment.map(|c| c.to_string()),
    })
}

fn parse_kv_line(line: &str) -> Option<KeyValue> {
    let (content, _comment) = strip_comment(line);
    let content = content.trim();
    if content.is_empty() {
        return None;
    }
    let eq = content.find('=')?;
    let key = content[..eq].trim().to_string();
    let value = content[eq + 1..].trim().to_string();
    if key.is_empty() {
        return None;
    }
    Some(KeyValue { key, value })
}

fn parse_named_line(line: &str) -> Option<(String, String)> {
    let (content, _comment) = strip_comment(line);
    let content = content.trim();
    if content.is_empty() {
        return None;
    }
    let eq = content.find('=')?;
    let name = content[..eq].trim().to_string();
    let raw = content[eq + 1..].trim().to_string();
    Some((name, raw))
}

pub fn parse(input: &str) -> SurgeConfig {
    let mut cfg = SurgeConfig::default();
    let mut current = String::new();
    let mut other_buf: Vec<String> = Vec::new();
    let mut other_name = String::new();

    let flush_other = |name: &mut String, buf: &mut Vec<String>, cfg: &mut SurgeConfig| {
        if !name.is_empty() && !buf.is_empty() {
            cfg.other_sections
                .push((name.clone(), buf.join("\n")));
        }
        name.clear();
        buf.clear();
    };

    for raw_line in input.lines() {
        let trimmed = raw_line.trim();
        if trimmed.starts_with('[') && trimmed.ends_with(']') {
            if !other_name.is_empty() {
                let mut n = other_name.clone();
                flush_other(&mut n, &mut other_buf, &mut cfg);
                other_name.clear();
            }
            current = trimmed[1..trimmed.len() - 1].trim().to_string();
            if !matches!(
                current.as_str(),
                "General" | "Replica" | "Proxy" | "Proxy Group" | "Rule"
            ) {
                other_name = current.clone();
            }
            continue;
        }
        if trimmed.is_empty() {
            if !other_name.is_empty() {
                other_buf.push(String::new());
            }
            continue;
        }
        if trimmed.starts_with('#') || trimmed.starts_with("//") {
            if !other_name.is_empty() {
                other_buf.push(raw_line.to_string());
            }
            continue;
        }
        match current.as_str() {
            "General" => {
                if let Some(kv) = parse_kv_line(raw_line) {
                    cfg.general.push(kv);
                }
            }
            "Replica" => {
                if let Some(kv) = parse_kv_line(raw_line) {
                    cfg.replica.push(kv);
                }
            }
            "Proxy" => {
                if let Some((name, raw)) = parse_named_line(raw_line) {
                    cfg.proxy.push(ProxyItem { name, raw });
                }
            }
            "Proxy Group" => {
                if let Some((name, raw)) = parse_named_line(raw_line) {
                    cfg.proxy_group.push(ProxyGroupItem { name, raw });
                }
            }
            "Rule" => {
                if let Some(r) = parse_rule_line(raw_line) {
                    cfg.rule.push(r);
                }
            }
            _ => {
                if !other_name.is_empty() {
                    other_buf.push(raw_line.to_string());
                }
            }
        }
    }

    if !other_name.is_empty() {
        let mut n = other_name.clone();
        flush_other(&mut n, &mut other_buf, &mut cfg);
    }

    cfg
}

/// Parse a Surge rule-set file. Lines are rules *without* the policy column.
/// Each line looks like `DOMAIN-SUFFIX,example.com` or `IP-CIDR,10.0.0.0/8,no-resolve`.
/// The policy is filled by the caller at match time from the RULE-SET line, so
/// we store an empty policy here.
pub fn parse_rule_set(input: &str) -> Vec<RuleItem> {
    let mut out = Vec::new();
    for raw_line in input.lines() {
        let (content, comment) = strip_comment(raw_line);
        let content = content.trim();
        if content.is_empty() {
            continue;
        }
        let parts: Vec<&str> = content.split(',').map(|p| p.trim()).collect();
        if parts.is_empty() {
            continue;
        }
        let rule_type = parts[0].to_uppercase();
        let (value, options_start) = if rule_type == "FINAL" {
            (String::new(), 1usize)
        } else if parts.len() < 2 {
            continue;
        } else {
            (parts[1].to_string(), 2usize)
        };
        let options = parts
            .iter()
            .skip(options_start)
            .map(|s| s.to_string())
            .collect();
        out.push(RuleItem {
            rule_type,
            value,
            policy: String::new(),
            options,
            comment: comment.map(|c| c.to_string()),
        });
    }
    out
}

pub fn serialize(cfg: &SurgeConfig) -> String {
    let mut out = String::new();

    if !cfg.general.is_empty() {
        out.push_str("[General]\n");
        for kv in &cfg.general {
            out.push_str(&format!("{} = {}\n", kv.key, kv.value));
        }
        out.push('\n');
    }

    if !cfg.replica.is_empty() {
        out.push_str("[Replica]\n");
        for kv in &cfg.replica {
            out.push_str(&format!("{} = {}\n", kv.key, kv.value));
        }
        out.push('\n');
    }

    if !cfg.proxy.is_empty() {
        out.push_str("[Proxy]\n");
        for p in &cfg.proxy {
            out.push_str(&format!("{} = {}\n", p.name, p.raw));
        }
        out.push('\n');
    }

    if !cfg.proxy_group.is_empty() {
        out.push_str("[Proxy Group]\n");
        for g in &cfg.proxy_group {
            out.push_str(&format!("{} = {}\n", g.name, g.raw));
        }
        out.push('\n');
    }

    if !cfg.rule.is_empty() {
        out.push_str("[Rule]\n");
        for r in &cfg.rule {
            let mut line = if r.rule_type == "FINAL" {
                format!("{},{}", r.rule_type, r.policy)
            } else {
                format!("{},{},{}", r.rule_type, r.value, r.policy)
            };
            for opt in &r.options {
                line.push(',');
                line.push_str(opt);
            }
            if let Some(c) = &r.comment {
                line.push_str("  ");
                line.push_str(c);
            }
            line.push('\n');
            out.push_str(&line);
        }
        out.push('\n');
    }

    for (name, body) in &cfg.other_sections {
        out.push_str(&format!("[{}]\n", name));
        out.push_str(body);
        if !body.ends_with('\n') {
            out.push('\n');
        }
        out.push('\n');
    }

    out
}
