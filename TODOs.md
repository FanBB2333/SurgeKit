# SurgeKit 项目规划

> 基于 Tauri v2 的 Surge 配置文件可视化编辑工具

---

## 一、项目概述

| 项目 | 描述 |
|---|---|
| **名称** | SurgeKit |
| **定位** | macOS 桌面端 Surge 配置管理工具 |
| **框架** | Tauri v2 + Rust（后端） + React 19 + Vite + TypeScript（前端） |
| **目标用户** | 使用 Surge 的普通/进阶用户 |
| **核心价值** | 可视化编辑 `.conf` 配置，告别手写纯文本 |

---

## 二、核心功能（MVP）

### 2.1 配置文件管理
- 打开 / 导入本地 `.conf` 文件
- 保存 / 另存为
- 最近打开记录

### 2.2 配置解析与可视化
- 解析各 Section：`[General]` / `[Proxy]` / `[Proxy Group]` / `[Rule]`
- 以结构化表格 / 表单展示各字段
- 支持字段内联编辑

### 2.3 配置生成
- 根据表单数据生成标准 `.conf` 文本
- 生成前预览原始文本
- 格式校验（基础字段校验）

### 2.4 规则管理
- 规则列表增删改排序
- 支持常用规则类型：`DOMAIN-SUFFIX` / `IP-CIDR` / `GEOIP` / `FINAL` 等

---

## 三、技术选型

```
SurgeKit/
├── 前端（React 19 + Vite + TypeScript + Tailwind CSS）
│   ├── 配置编辑 UI
│   ├── 规则列表组件
│   └── 文本预览 Panel
│
└── 后端（Rust / Tauri Commands）
    ├── 文件读写         → 自定义 Rust command（std::fs）
    ├── 文件选择对话框   → tauri-plugin-dialog
    └── .conf 解析      → 手写 Rust parser
```

---

## 四、项目结构

```
SurgeKit/
├── src-tauri/          # Rust 后端
│   ├── src/
│   │   ├── main.rs
│   │   └── commands/
│   │       ├── file.rs       # 读写文件
│   │       └── parser.rs     # 解析 .conf
│   └── Cargo.toml
│
├── src/                # Vue 前端
│   ├── components/
│   │   ├── KVTable.tsx       # [General] / [Replica] 编辑
│   │   ├── ProxyEditor.tsx   # [Proxy] 编辑
│   │   ├── ProxyGroupEditor.tsx
│   │   ├── RulesEditor.tsx   # [Rule] 编辑
│   │   ├── RuleTester.tsx    # 规则匹配测试
│   │   └── RawPreview.tsx    # 原始文本预览
│   └── App.tsx
│
└── package.json
```

---

## 五、开发阶段

### Phase 1 — 基础骨架（1~2 周）
- [ ] 初始化 Tauri v2 项目
- [ ] 实现文件打开 / 保存（Rust commands）
- [ ] 实现基础 `.conf` 解析（按行 + Section 分组）
- [ ] 前端基础布局（侧边 Section 导航 + 主内容区）

### Phase 2 — 核心编辑功能（2~3 周）
- [ ] General / Proxy / Rule 可视化编辑表单
- [ ] 规则列表增删改排序
- [ ] 实时文本预览（右侧 Panel）
- [ ] 基础字段校验

### Phase 3 — 体验打磨（1 周）
- [ ] 最近文件记录
- [ ] 未保存变更提示
- [ ] 深色模式
- [ ] 打包 `.dmg` 分发

---

## 六、暂不做（后续迭代）

- 订阅链接管理 / 远程更新
- 多配置文件对比
- 规则集导入（RULE-SET）
- iOS 版本

---

## 七、依赖速查

| 类别 | 依赖 |
|---|---|
| 前端框架 | React 19 + Vite + TypeScript |
| UI 样式 | Tailwind CSS |
| Tauri 插件 | `tauri-plugin-fs` `tauri-plugin-dialog` |
| Rust 解析 | `ini` crate 或手写 parser |
| 打包 | Tauri 内置 bundler（生成 `.dmg`） |
