# SurgeKit

[![CI](https://github.com/FanBB2333/SurgeKit/actions/workflows/ci.yml/badge.svg)](https://github.com/FanBB2333/SurgeKit/actions/workflows/ci.yml)
[![Pages](https://github.com/FanBB2333/SurgeKit/actions/workflows/pages.yml/badge.svg)](https://github.com/FanBB2333/SurgeKit/actions/workflows/pages.yml)

一个基于 **Tauri v2 + React + Rust** 的桌面工具，用结构化编辑、实时预览与规则匹配测试，取代手写 `.conf` 的繁琐。

> **展示站点**：<https://fanbb2333.github.io/SurgeKit/>

## 功能亮点

- **结构化编辑** — `[General]` / `[Proxy]` / `[Proxy Group]` / `[Rule]` 都有专属编辑器；策略组成员以 chip 形式可拖放、带补全
- **实时预览** — 改动随时序列化为标准 `.conf`
- **规则匹配测试** — 域名 / URL / IPv4 / IPv6 按顺序匹配；支持 DEST-PORT / PROCESS-NAME / GEOIP 等 token；RULE-SET 可映射到本地 `.list` 文件后展开
- **撤销重做 + 脏态守护** — 100 步历史栈（⌘Z/⌘⇧Z），切换文件前有未保存改动时弹出二次确认
- **配置校验** — 重复节点、未解析 policy、畸形 CIDR、缺失 FINAL 等问题即时高亮
- **批量导入** — 粘贴多行规则，自动补 policy
- **最近文件 + 深色模式** — 跟随系统或手动切换

## 项目结构

```
.
├── src/              # React 前端（主应用）
├── src-tauri/        # Rust 后端 — 解析器、序列化、规则测试
├── landing/          # 静态展示站点（GitHub Pages 部署）
└── .github/workflows # CI + Pages 部署
```

## 本地开发

```bash
pnpm install

# 主应用（桌面窗口）
pnpm tauri dev

# 仅前端（浏览器中跑 UI 但 tauri API 不可用）
pnpm dev

# 展示站点
pnpm landing:dev
```

## 构建

```bash
pnpm build            # 前端产物到 dist/
pnpm landing:build    # 展示站点到 landing/dist/
pnpm tauri build      # 生成桌面安装包（.dmg / .msi / .deb）
```

## License

MIT. 与 Surge Networks 无关联，仅为非官方社区工具。
