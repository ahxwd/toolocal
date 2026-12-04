# Release Notes

## v0.1.4 (2026-12-04)

### ✨ Features
- **子路径挂载与端口配置**：在 [config.yaml](file:///data/code/toolocal/config.yaml) 中新增 `base_path` 与 `port` 配置项（支持 `--base-path` 与 `--port` 命令行覆盖），前端采用相对路径构建与请求，方便 Nginx 子路径反向代理。

### ⚡ Optimizations & Refactors
- **HTTP 服务超时与并发压测**：为 `http.Server` 增加 `ReadHeaderTimeout`（10s）与 `IdleTimeout`（60s）防止慢速请求攻击；新增 `BenchmarkHealthz` 与 `BenchmarkStaticIndex` 并发性能压测。

### 🐞 Bug Fixes
- **子路径下载链接修复**：将常用软件下载列表返回的 `URL` 改为相对路径 `downloads/...`，修复挂载在子路径下时下载链接丢失前缀的问题。

## v0.1.3 (2026-12-04)

### ✨ Features
- **全局可访问 IP 白名单**：在 `config.yaml` 中新增 `allow_ips` 配置项，支持精确 IP 与 CIDR 网段；留空默认允许所有 IP 访问，配置后未命中白名单的 IP 将返回 `403 Forbidden`。

### ⚡ Optimizations & Refactors
- **iPhone / 安卓移动端布局优化**：新增 `viewport-fit=cover` 与安全区域内边距适配；移动端输入框/选择器字号设为 `16px` 防止 iOS Safari 自动放大；优化移动端顶栏搜索空间、折叠菜单主题切换与 `44px` 触控高度。

### 🐞 Bug Fixes
- **主题选择器图标重叠修复**：为桌面端主题 `<select>` 添加 `appearance-none` 与右侧 `ChevronDown` 图标，解决原生下拉箭头与自定义图标重叠问题。

## v0.1.2 (2026-12-03)

### ✨ Features
- **常用工具下载分类与说明**：支持在 `downloads_dir` 下通过子文件夹自动归类，支持 `meta.json` 或同名 `.desc.txt` 为分类和文件配置中文说明，前端支持分类标签筛选。
- **直链分享自定义有效期**：有效期支持「永久」与「自定义周期（分钟 / 小时 / 天）」。
- **全局交互增强**：支持 URL Hash 路由同步（刷新保留当前工具）、`⌘K`/`Ctrl+K` 搜索快捷键、点击外部/`Esc` 关闭下拉、工具页「返回全部工具」入口。

### 🐞 Bug Fixes & ⚡ Refactors
- **文本框对齐与留白优化**：统一双栏工具的等高标题栏，修复左右文本框错位问题；收敛空状态默认高度并支持垂直拖拽调整。
- **主题与移动端适配**：优化移动端顶部导航宽度分配，修复搜索面板、正则工具、时间戳工具在暗色主题下的样式一致性。

## v0.1.1 (2026-12-03)

### ✨ Features
- **单文件一键部署**：新增 [deploy/toolocal.service](file:///data/code/toolocal/deploy/toolocal.service) 与 [deploy/install.sh](file:///data/code/toolocal/deploy/install.sh)，支持一键部署到 `/opt/toolocal` 并注册 systemd 服务。
- **运维可观测性**：新增 `GET /healthz` 健康检查接口与 `SIGINT`/`SIGTERM` 优雅停机（Graceful Shutdown）。
- **移动端适配与主题强调色**：新增移动端汉堡导航菜单，并为 One Dark Pro Flat、Nord Flat、Tokyo Night Flat 统一主按钮强调色。
- **自动化单元测试**：新增 `config_test.go`、`files_test.go`、`rotating_test.go` 核心单元测试。

## v0.1.0 (2026-12-03)

### ✨ Features
- **全量首页与三段式导航**：顶部精简为「工具」「文档」「软件」三个主菜单，首页展示全部工具与文档入口卡片。
- **常用命令速查**：新增 Linux、关系型数据库 SQL、Kafka、Elasticsearch、Kubernetes 常用只读运维命令，支持关键词检索与「参数与指标说明」展开。
- **常用工具下载页**：支持通过 `config.yaml` 配置 `downloads_dir` 目录，自动同步展示并下载内网工具包。
- **直链分享升级**：支持文件与文本分享、自定义提取码（默认 4 位）、纯 JS 端到端加密防抓包（兼容 HTTP 内网环境），支持配置短链位数（`share_code_length`）与 KDF 迭代次数（`share_kdf_iterations`）。
- **多套 Flat 暗色主题**：新增 One Dark Pro Flat、Nord Flat、Tokyo Night Flat 与极简暗黑主题。
- **安全与审计**：新增 `upload_allow_ips` 上传白名单、静默访问日志（`access.log`）与直链分享审计日志（`share.log`），支持 100MB 自动 gzip 压缩与按保留天数自动清理。

### 🐞 Bug Fixes
- 修复内网 HTTP 环境下 `crypto.subtle is undefined` 导致加密分享失败的问题。
- 修复 Web 接口测试未填协议头时命中前端路由的问题，并支持浏览器本地直连与协议选择。
