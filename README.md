# Toolocal

面向内网研发与运维团队的一站式轻量级本地工具箱（Go + React + SQLite 单二进制部署，无需外网依赖）。

## 核心特性

- **技术工具**：JSON/YAML 互转、Web 接口测试（浏览器本地直连）、Base64 编解码（支持 URL-Safe）、正则测试、时间戳转换（多时区 + 相对时间）、UUID 生成、URL 编解码与参数解析、Cron 解析、HTTP 状态码、SQL 格式化、进制转换
- **文档图片**：图片 Base64 互转、Excel 转 CSV
- **效率工具**：二维码生成（自定义容错与配色）、随机密码/易记口令生成、字数统计、文本去重、文本比对、时间计算器、拼音转换、**直链分享**（支持文件与文本、自定义有效期周期/永久、自定义提取码、客户端纯 JS 端到端加密防抓包）
- **文档**：常用命令速查（Linux、关系型数据库 SQL、Kafka、Elasticsearch、Kubernetes），附带参数说明与输出指标解读
- **软件**：常用工具集中下载（支持子文件夹分类、`meta.json` / `.desc.txt` 说明配置与关键词检索）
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
- `access_log` / `share_log`：访问日志与分享审计日志路径、保留天数与单文件压缩阈值（MB）
