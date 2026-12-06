# Toolocal

面向内网研发与运维团队的一站式轻量级本地工具箱（Go + React + SQLite 单二进制部署，无需外网依赖）。

## 核心特性

- **首页导航**：支持「我的收藏」与「最近使用」本地缓存（默认各展示 5 个，支持展开/收起），覆盖工具、文档与软件
- **技术工具**：JSON/YAML 互转、**JSON 键值提取**（关键字/路径按行提取）、Web 接口测试（浏览器本地直连）、Base64 编解码（支持 URL-Safe）、正则测试、时间戳转换（多时区 + 相对时间）、UUID 生成、URL 编解码与参数解析、Cron 解析、HTTP 状态码、SQL 格式化、进制转换、**RAID 容量计算**、**smartctl 磁盘分析**、**本机 IP 查看**
- **文档图片**：图片 Base64 互转、**图片区域抠图**（`0~1` 归一化 `rect`）、**浏览器/屏幕/图片分辨率**、Excel 转 CSV
- **效率工具**：二维码生成（自定义容错与配色、点击放大扫码）、随机密码/易记口令生成、字数统计、文本去重、文本比对、时间计算器（支持毫秒级时间差）、拼音转换、**直链分享**（支持文件与文本、自定义有效期周期/永久、自定义提取码与防爆破限流、客户端纯 JS 端到端加密防抓包、支持修改分享参数与保留历史记录）
- **文档**：常用命令速查（Linux、关系型数据库 SQL、Kafka、Elasticsearch、Kubernetes），附带参数说明与输出指标解读，支持管理员在线增删改
- **软件**：常用工具集中下载（支持子文件夹分类、`meta.json` / `.desc.txt` 说明配置、关键词检索、**直链/curl 一键复制**、**大文件分块在线预览**、**单文件阅读密码**与管理员全页编辑）
- **多套 Flat 主题**：浅色默认、极简暗黑、One Dark Pro Flat、Nord Flat、Tokyo Night Flat
- **运维与审计**：静默访问日志采集、直链分享审计日志、达到 100MB 自动 gzip 压缩与按天自动清理、IP 上传白名单

## 快速启动

```bash
# 1. 构建前端
cd frontend && npm install && npm run build

# 2. 编译后端（嵌入前端静态资源）
cd .. && go build -o toolocal .

# 3. 启动服务（默认监听 8080，读取 ./config.yaml）
./toolocal
```

## 配置文件 (`config.yaml`)

启动时可通过 `-config ./config.yaml` 指定配置文件路径，支持配置：
- `downloads_dir`：常用工具下载目录
- `share_code_length`：直链短链 URI 位数（默认 `4`）
- `share_kdf_iterations`：直链分享 PBKDF2 迭代次数（默认 `10000`）
- `upload_allow_ips`：允许上传直链分享的 IP/CIDR 白名单
- `allow_ips` / `admin_allow_ips`：全局与管理端 IP/CIDR 访问白名单
- `trusted_proxies`：受信任的反向代理 IP/CIDR（仅当直连来源命中时才解析 `X-Forwarded-For` / `X-Real-IP`）
- `access_log` / `share_log`：访问日志与分享审计日志路径、保留天数与单文件压缩阈值（MB）

## 最新特性补充

- **首页公告与后台管理**：支持在 `/admin` 后台「公告」页发布、编辑、删除历史公告并设置有效期，首页「我的收藏」上方自动展示有效公告（过期或无公告自动隐藏），支持在 `config.yaml` 与系统设置中配置 `announcement_max_length`。
- **直链分享磁盘生命周期**：支持配置 `share_archive_days`（默认 90 天压缩归档）、`share_delete_days`（默认 180 天清理磁盘）与 `share_max_disk_mb`（默认不限制），始终保留数据库记录并保护永久分享文件，后台支持查看磁盘状态与按名称/时间范围筛选。
- **时区与默认免密**：支持 `timezone` 配置（默认 `Asia/Shanghai`），`auth_enabled` 默认关闭。

## Docker 部署

项目已提供 [Dockerfile](file:///data/code/toolocal/Dockerfile) 与 [docker-compose.yml](file:///data/code/toolocal/docker-compose.yml)：

```bash
# 使用 Docker Compose 一键构建并启动
docker compose up -d
```

或直接使用 `docker build` / `docker run`：

```bash
docker build -t toolocal:latest .
docker run -d --name toolocal \
  -p 8080:8080 \
  -v $(pwd)/config.yaml:/app/config.yaml \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/downloads:/app/downloads \
  --restart unless-stopped \
  toolocal:latest
```
