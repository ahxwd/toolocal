# Toolocal 架构设计文档 (DESIGN.md)

本文档用于记录 Toolocal 的整体架构、模块划分与核心实现机制，供后续维护及大模型辅助开发参考。

## 1. 技术栈
- **后端**：Go 1.22+（标准库 `net/http` 路由 + `embed.FS` 嵌入前端产物 + SQLite）
- **前端**：React 18 + TypeScript + Vite 6 + Tailwind CSS v4 + Lucide Icons

## 2. 目录结构
```text
toolocal/
├── main.go                     # 入口：加载 config.yaml、初始化 SQLite/Logger/Routes、启动 HTTP 服务
├── config.yaml                 # YAML 运行时配置文件
├── internal/
│   ├── config/config.go        # 零依赖 YAML 配置解析器
│   ├── db/sqlite.go            # SQLite 存储（直链分享元数据）
│   ├── cleaner/cleaner.go      # 定时清理过期分享文件
│   ├── logger/rotating.go      # 线程安全日志轮转器（达阈值自动 gzip 压缩 + 按天数清理）
│   ├── middleware/accesslog.go # 静默外部访问日志中间件
│   └── handler/
│       ├── files.go            # 直链分享上传（含 IP 白名单与审计日志）与下载
│       ├── downloads.go        # 常用工具目录扫描与下载
│       └── proxy.go            # 可选服务端 HTTP 代理接口
└── frontend/
    └── src/
        ├── App.tsx             # 顶部三菜单导航（工具/文档/软件）、全量首页卡片、主题切换
        ├── index.css           # Flat 暗色主题 CSS 变量覆盖
        ├── components/ToolLayout.tsx
        └── tools/              # 各独立工具模块
```

## 3. 核心机制设计
### 3.1 直链分享端到端加密
- 为兼容内网非 HTTPS 环境（`crypto.subtle` 不可用），前端采用纯 JS 实现的 `SHA-256` + `HMAC-SHA256` + `PBKDF2-HMAC-SHA256` + `CTR` 流加密。
- 口令先经 `MD5` 摘要并与原口令组合（`md5(password):password`）作为密钥派生材料，结合 16 字节随机 Salt 与 12 字节 IV 生成 256 位密钥，附带 32 字节 HMAC 完整性校验标签（魔数头 `PQENC1`）。

### 3.2 日志轮转与审计
- `access_log`（默认 `./logs/access.log`）与 `share_log`（默认 `./logs/share.log`）共用 `RotatingLogger`。
- 写入前检查文件大小，达到 `max_size_mb`（默认 100MB）时原子重命名并异步 gzip 压缩，每 6 小时清理超过 `retention_days` 的 `.gz` 归档。
