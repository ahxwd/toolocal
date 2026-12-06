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
│   ├── middleware/
│   │   ├── accesslog.go        # 静默外部访问日志中间件与统一 ClientIP 提取
│   │   └── ipallow.go          # 全局与管理端 IP/CIDR 白名单拦截中间件
│   └── handler/
│       ├── files.go            # 直链分享上传（含 IP 白名单、提取码防爆破限流与审计日志）与下载
│       ├── downloads.go        # 常用工具目录扫描、Range 分块预览与单文件密码校验下载
│       ├── auth.go             # 全局登入口令验证（当日有效 HMAC 会话、复杂度校验与 5 次失败锁定）
│       └── admin.go            # 管理端接口（命令/水印/分享编辑与软取消/软件全页编辑上传）
└── frontend/
    └── src/
        ├── App.tsx             # 顶部导航（含首页）、首页收藏/最近使用（localStorage）、全量卡片、主题与三语切换
        ├── i18n.tsx            # 中/英/德三语上下文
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

### 3.3 安全与访问控制
- **受信任代理与真实 IP 提取**：`middleware.SetTrustedProxies(cfg.TrustedProxies)` 配置受信任反向代理列表；仅当 `r.RemoteAddr` 命中该列表时才解析 `X-Forwarded-For`（从右往左取最后一个非受信任代理 IP）或 `X-Real-IP`，否则直接忽略代理头。
- **IP 白名单**：支持全局 `allow_ips` 与管理端 `admin_allow_ips`（为空时默认仅放行 `127.0.0.1` 与 `::1`）。
- **直链提取码限流**：按 `code + ":" + clientIP` 记录连续错误次数，达 5 次锁定 5 分钟（返回 `429`）。
- **HTTP 安全响应头**：全局注入 `X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、`Referrer-Policy: strict-origin-when-cross-origin`。

## 新增数据表与接口补充

- **公告表（`announcements`）**：存储 `id`、`title`、`content`、`expires_at`、`created_at`。
  - 公开接口：`GET /api/announcement` 返回当前未过期的最新公告。
  - 管理接口：`GET /api/admin/announcements`、`POST /api/admin/announcements`、`PUT /api/admin/announcements/{id}`、`DELETE /api/admin/announcements/{id}`。
- **分享磁盘生命周期（`internal/cleaner`）**：按 `share_archive_days` / `share_delete_days` / `share_max_disk_mb` 对物理文件执行 `.gz` 压缩归档或清理（跳过永久分享 `expires_at IS NULL`），数据库记录始终保留并通过 `GET /api/admin/shares` 返回 `disk_status`（`exists` / `archived` / `missing`）。
