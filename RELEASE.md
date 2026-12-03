# Release Notes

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
